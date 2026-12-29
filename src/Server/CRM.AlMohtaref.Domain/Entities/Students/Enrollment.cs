using CRM.AlMohtaref.Domain.Entities.Users;
using CRM.AlMohtaref.Domain.Enums;

namespace CRM.AlMohtaref.Domain.Entities.Students;

public class Enrollment
{
    public Guid Id { get; private set; }

    public Guid CreatedByUserId { get; private set; }

    public Guid CourseId { get; private set; }

    public Guid StudentId { get; private set; }

    public decimal TotalPayment { get; private set; }

    public User CreatedByUser { get; private set; }

    public Course Course { get; private set; }

    public Student Student { get; private set; }

    public ICollection<Payment> Payments { get; private set; }

    public PaymentStatus PaymentStatus { get; private set; }

    private Enrollment()
    {
        CreatedByUser = null!;
        Course = null!;
        Student = null!;
        PaymentStatus = PaymentStatus.Unpaid;
        Payments = new List<Payment>();
    }

    public Enrollment(Guid createdByUserId, Guid courseId, Guid studentId, decimal totalPayment = 0)
        : this()
    {
        CreatedByUserId = createdByUserId;
        CourseId = courseId;
        StudentId = studentId;
        TotalPayment = totalPayment;
    }

    public void AddPayment(Guid createdByUserId, decimal amountPaid, string? receiptUrl = null)
    {
        Payments.Add(new Payment(createdByUserId, Id, amountPaid, receiptUrl));
        TotalPayment += amountPaid;
    }


    public Enrollment(Guid enrolmentId, Guid createdByUserId, Guid courseId, Guid studentId, decimal totalPayment = 0)
      : this(createdByUserId , courseId , studentId , totalPayment)
    {
        this.Id = enrolmentId;
    }
}
