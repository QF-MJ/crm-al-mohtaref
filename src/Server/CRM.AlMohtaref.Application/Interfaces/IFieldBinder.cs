using CRM.AlMohtaref.Application.Common.Fields;

namespace CRM.AlMohtaref.Application.Interfaces;

// Turns a stored field path ("Contact.FullName") into a ready-to-use binding.
// Resolve once per sheet column, then call binding.Apply for every row.
public interface IFieldBinder
{
    FieldBinding Resolve(string fieldPath);
}