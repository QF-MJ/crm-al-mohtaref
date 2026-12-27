namespace CRM.AlMohtaref.Application.Common.Extensions;

public static class NumberExtensions
{
    public static decimal ToPercentageOf(this int value, int total, int decimals = 2)
    {
        if (total <= 0)
            return 0;

        return Math.Round((decimal)value / total * 100, decimals);
    }
}
