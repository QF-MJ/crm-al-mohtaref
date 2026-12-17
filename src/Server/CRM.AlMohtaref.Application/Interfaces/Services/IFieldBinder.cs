using CRM.AlMohtaref.Application.Common.Fields;

namespace CRM.AlMohtaref.Application.Interfaces.Services;


public interface IFieldBinder
{
    FieldBinding Resolve(string fieldPath);
}