using CRM.AlMohtaref.Application.Features.Lookups.Dtos;
using CRM.AlMohtaref.Domain.Extensions;

namespace CRM.AlMohtaref.Application.Common.Extensions;

public static class EnumLookupExtensions
{
    public static List<EnumItemDto> ToEnumItems<TEnum>() where TEnum : struct, Enum
    {
        return Enum.GetValues<TEnum>()
            .Select(e => new EnumItemDto(
                Convert.ToInt32(e),
                e.ToString(),
                e.ToArabicName()))
            .ToList();
    }
}
