using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Domain.Entities.Forms;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories;

public interface IOptionRepository : IAddRepository<Option>
{
    Task<List<Option>> GetByTextsWithTagsAsync(IReadOnlyCollection<string> optionTexts, CancellationToken ct = default);
}
