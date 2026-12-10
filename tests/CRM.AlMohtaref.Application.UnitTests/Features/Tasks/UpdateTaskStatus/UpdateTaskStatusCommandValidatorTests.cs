using CRM.AlMohtaref.Application.Features.Tasks;
using CRM.AlMohtaref.Application.Features.Tasks.UpdateTaskStatus;
using FluentValidation.TestHelper;
using TaskStatus = CRM.AlMohtaref.Domain.Entities.Tasks.TaskStatus;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.UpdateTaskStatus;

// Validator = configuration rules only (shape of the input).
public class UpdateTaskStatusCommandValidatorTests
{
    private readonly UpdateTaskStatusCommandValidator _validator = new();

    // ---------- Builders ----------

    private static UpdateTaskStatusCommand Valid(TaskStatus status = TaskStatus.Pending) =>
        new(Guid.NewGuid(), status);

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<TaskStatus>().Select(s => new object[] { s });

    // ---------- Happy path ----------

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void ValidCommand_ForEveryDefinedStatus_HasNoErrors(TaskStatus status)
    {
        _validator.TestValidate(Valid(status)).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- TaskId ----------

    [Fact]
    public void TaskId_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { TaskId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.TaskId)
            .WithErrorMessage("معرف المهمة مطلوب");
    }

    [Fact]
    public void TaskId_NonEmpty_Passes()
    {
        _validator.TestValidate(Valid() with { TaskId = Guid.NewGuid() })
            .ShouldNotHaveValidationErrorFor(x => x.TaskId);
    }

    // ---------- Status ----------

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    [InlineData(-1)]
    [InlineData(99)]
    public void Status_Undefined_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { Status = (TaskStatus)raw })
            .ShouldHaveValidationErrorFor(x => x.Status)
            .WithErrorMessage("حالة المهمة غير صالحة");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void MultipleInvalidFields_ReportsEachOne()
    {
        var command = new UpdateTaskStatusCommand(Guid.Empty, (TaskStatus)99);

        var result = _validator.TestValidate(command);

        result.ShouldHaveValidationErrorFor(x => x.TaskId);
        result.ShouldHaveValidationErrorFor(x => x.Status);
    }
}