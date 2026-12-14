namespace CRM.AlMohtaref.Api.Contracts.Tasks;

public class CreateSubTaskRequestItem
{
    public Guid ContactId { get; set; }

    public List<Guid> StudentIds { get; set; } = [];
}