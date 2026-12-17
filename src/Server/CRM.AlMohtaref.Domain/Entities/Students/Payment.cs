using CRM.AlMohtaref.Domain.Entities.Users;

namespace CRM.AlMohtaref.Domain.Entities.Students;

public class Payment
{
    public Guid Id { get; private set; }

    public Guid CreatedByUserId { get; private set; }

    public Guid EnrollmentId { get; private set; }

    public decimal AmountPaid { get; private set; }

    public string? ReceiptUrl { get; private set; }

    public User CreatedByUser { get; private set; }

    public Enrollment Enrollment { get; private set; }

    private Payment()
    {
        CreatedByUser = null!;
        Enrollment = null!;
    }

    public Payment(Guid createdByUserId, Guid enrollmentId, decimal amountPaid, string? receiptUrl = null)
        : this()
    {
        CreatedByUserId = createdByUserId;
        EnrollmentId = enrollmentId;
        AmountPaid = amountPaid;
        ReceiptUrl = receiptUrl;
    }
}
