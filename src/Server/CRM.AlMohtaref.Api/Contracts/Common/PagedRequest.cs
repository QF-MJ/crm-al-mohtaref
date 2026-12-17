namespace CRM.AlMohtaref.Api.Contracts.Common;

public abstract record PagedRequest
{
    private readonly int _pageNumber = 1;

    public int PageNumber
    {
        get => _pageNumber;
        init => _pageNumber = value < 1 ? 1 : value;
    }
}
