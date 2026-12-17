using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Forms;

public interface IOptionSetRepository :
    IAddRepository<OptionSet>,
    IDeleteRepository<OptionSet>
{
    Task<Guid?> GetIdByHashAsync(string hash, CancellationToken ct = default);

    Task<bool> IsUsedByOtherAsync(Guid optionSetId, Guid questionSheetId, CancellationToken ct = default);
}
