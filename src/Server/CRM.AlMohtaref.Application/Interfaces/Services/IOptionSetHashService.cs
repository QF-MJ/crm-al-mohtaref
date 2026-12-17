namespace CRM.AlMohtaref.Application.Interfaces.Services;

public interface IOptionSetHashService
{
    string ComputeHash(IEnumerable<Guid> optionIds);
}