namespace CRM.AlMohtaref.Application.Features.Contacts.Dtos.ImportContacts;

// How an imported row is matched with an existing contact.
public enum ContactMatchMode
{
    // same phone number (default)
    Phone = 1,

    // same full name (falls back to the phone when the row has no name)
    Name = 2,

    // same phone number, otherwise same full name
    PhoneOrName = 3
}