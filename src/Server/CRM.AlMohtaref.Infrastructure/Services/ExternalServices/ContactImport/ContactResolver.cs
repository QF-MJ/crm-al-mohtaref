using CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;
using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;

// Scoped + stateful. LoadAsync: ONE query for every row of the import. Resolve: in memory only.
// New contacts are indexed immediately, so two rows of the same parent in one import merge.
public sealed class ContactResolver(IContactRepository contacts) : IContactResolver
{
    private readonly Dictionary<string, Contact> _byPhone = new();
    private readonly Dictionary<string, Contact> _byName = new();
    private ContactMatchMode _mode = ContactMatchMode.Phone;

    public async Task LoadAsync(IReadOnlyCollection<ParsedRow> rows, ContactMatchMode mode, CancellationToken ct)
    {
        _mode = mode;

        var phones = new HashSet<string>();
        var names = new HashSet<string>();

        foreach (var row in rows)
        {
            var byName = mode != ContactMatchMode.Phone && row.ContactName != null;

            if (row.Phone != null && (mode != ContactMatchMode.Name || !byName))
                phones.Add(row.Phone);

            if (byName)
                names.Add(row.ContactName!);
        }

        if (phones.Count == 0 && names.Count == 0)
            return;

        foreach (var contact in await contacts.GetMatchingAsync(phones, names, ct))
            Index(contact);
    }

    public (Contact Contact, Student? Student) Resolve(ParsedRow row, Guid? userId)
    {
        var contact = Find(row);

        if (contact == null)
        {
            contact = new Contact(row.Phone!, row.ContactName, userId);
            contacts.Add(contact);
            Index(contact);
        }
        else
        {
            contact.FillNameIfEmpty(row.ContactName);
        }

        foreach (var tagId in row.ContactTagIds)
            contact.AddTag(tagId);

        Apply(row, contact);

        if (!row.HasStudentData)
            return (contact, null);

        var student = FindOrCreateStudent(contact, row, userId);
        if (student == null)
            return (contact, null);

        foreach (var tagId in row.StudentTagIds)
            student.AddTag(tagId);

        Apply(row, student);

        return (contact, student);
    }

    // Generic fields: the binding (path from the DB) decides which property is written.
    // Only empty values are filled, existing data is never overwritten.
    private static void Apply(ParsedRow row, object entity)
    {
        foreach (var field in row.Fields)
        {
            if (field.Binding.AppliesTo(entity))
                field.Binding.Apply(entity, field.Value);
        }
    }

    private Contact? Find(ParsedRow row)
    {
        Contact? found = null;

        if ((_mode != ContactMatchMode.Name || row.ContactName == null) && row.Phone != null)
            _byPhone.TryGetValue(row.Phone, out found);

        if (found == null && _mode != ContactMatchMode.Phone && row.ContactName != null)
            _byName.TryGetValue(ImportNormalizer.NormalizeName(row.ContactName), out found);

        return found;
    }

    private static Student? FindOrCreateStudent(Contact contact, ParsedRow row, Guid? userId)
    {
        if (row.StudentName == null)
        {
            if (contact.Students.Count == 0)
                return contact.AddStudent(null, userId);

            // several children and no name in the row: cannot decide
            return contact.Students.Count == 1 ? contact.Students.First() : null;
        }

        var key = ImportNormalizer.NormalizeName(row.StudentName);

        foreach (var student in contact.Students)
        {
            if (ImportNormalizer.NormalizeName(student.FullName) == key)
                return student;
        }

        return contact.AddStudent(row.StudentName, userId);
    }

    private void Index(Contact contact)
    {
        _byPhone.TryAdd(contact.PhoneNumber, contact);

        if (!string.IsNullOrWhiteSpace(contact.FullName))
            _byName.TryAdd(ImportNormalizer.NormalizeName(contact.FullName), contact);
    }
}