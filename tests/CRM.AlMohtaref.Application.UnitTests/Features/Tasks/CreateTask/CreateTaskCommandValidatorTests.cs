using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using FluentValidation.TestHelper;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.CreateTask;

// Validator = configuration rules only (shape of the input and relations between its fields).
public class CreateTaskCommandValidatorTests
{
    private readonly CreateTaskCommandValidator _validator = new();

    private static readonly DateTime Start = new(2026, 11, 24);

    // ---------- Builders ----------

    private static bool IsOperational(TaskType t) =>
        t is TaskType.Contact or TaskType.FollowUp or TaskType.Confirmation or TaskType.Placement;

    /// A fully valid command for the given type (parent/campaign/issue filled as that type requires).
    private static CreateTaskCommand Valid(TaskType type = TaskType.Normal) => new(
        Title: "عنوان المهمة",
        Description: "وصف",
        Type: type,
        TaskStatus: TaskStatus.Pending,
        StartTime: Start,
        EndTime: Start.AddDays(7),
        AssignedToUserId: Guid.NewGuid(),
        ParentTaskId: IsOperational(type) ? Guid.NewGuid() : null,
        CampaignId: type == TaskType.Campaign ? Guid.NewGuid() : null,
        IssueId: type == TaskType.Issue ? Guid.NewGuid() : null,
        SubTasks: null,
        IsInternal: type == TaskType.Issue);


    private static CreateSubTaskItemCommand Item(int students = 1) =>
        new(Guid.NewGuid(), Enumerable.Range(0, students).Select(_ => Guid.NewGuid()).ToList());

    public static IEnumerable<object[]> AllCreatableTypes() =>
        Enum.GetValues<TaskType>().Where(t => t != TaskType.SubTask).Select(t => new object[] { t });

    public static IEnumerable<object[]> OperationalTypes() => new[]
    {
        new object[] { TaskType.Contact },
        new object[] { TaskType.FollowUp },
        new object[] { TaskType.Confirmation },
        new object[] { TaskType.Placement },
    };

    public static IEnumerable<object[]> TypesThatAllowSubTasks() => new[]
    {
        new object[] { TaskType.Contact },
        new object[] { TaskType.FollowUp },
        new object[] { TaskType.Confirmation },
        new object[] { TaskType.Placement },
    };

    public static IEnumerable<object[]> TypesThatDisallowSubTasks() => new[]
    {
        new object[] { TaskType.Normal },
        new object[] { TaskType.Campaign },
    };

    // ---------- Happy path ----------

    [Theory]
    [MemberData(nameof(AllCreatableTypes))]
    public void ValidCommand_ForEveryCreatableType_HasNoErrors(TaskType type)
    {
        _validator.TestValidate(Valid(type)).ShouldNotHaveAnyValidationErrors();
    }

    // ---------- Title ----------

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Title_NullEmptyOrWhitespace_Fails(string? title)
    {
        _validator.TestValidate(Valid() with { Title = title! })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("عنوان المهمة مطلوب");
    }

    [Fact]
    public void Title_200Chars_Passes()
    {
        _validator.TestValidate(Valid() with { Title = new string('أ', 200) })
            .ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    [Fact]
    public void Title_201Chars_Fails()
    {
        _validator.TestValidate(Valid() with { Title = new string('أ', 201) })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("عنوان المهمة يجب ألا يتجاوز 200 حرف");
    }

    // ---------- Description ----------

    [Fact]
    public void Description_Null_Passes()
    {
        _validator.TestValidate(Valid() with { Description = null })
            .ShouldNotHaveValidationErrorFor(x => x.Description);
    }

    [Fact]
    public void Description_2000Chars_Passes()
    {
        _validator.TestValidate(Valid() with { Description = new string('أ', 2000) })
            .ShouldNotHaveValidationErrorFor(x => x.Description);
    }

    [Fact]
    public void Description_2001Chars_Fails()
    {
        _validator.TestValidate(Valid() with { Description = new string('أ', 2001) })
            .ShouldHaveValidationErrorFor(x => x.Description)
            .WithErrorMessage("وصف المهمة يجب ألا يتجاوز 2000 حرف");
    }

    // ---------- Type ----------

    [Fact]
    public void Type_SubTask_Fails()
    {
        _validator.TestValidate(Valid() with { Type = TaskType.SubTask })
            .ShouldHaveValidationErrorFor(x => x.Type)
            .WithErrorMessage("لا يمكن إنشاء مهمة فرعية بشكل مباشر");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(9)]
    [InlineData(-1)]
    [InlineData(99)]
    public void Type_Undefined_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { Type = (TaskType)raw })
            .ShouldHaveValidationErrorFor(x => x.Type)
            .WithErrorMessage("نوع المهمة غير صالح");
    }

    // ---------- TaskStatus ----------

    public static IEnumerable<object[]> AllStatuses() =>
        Enum.GetValues<TaskStatus>().Select(s => new object[] { s });

    [Theory]
    [MemberData(nameof(AllStatuses))]
    public void TaskStatus_EveryDefinedValue_Passes(TaskStatus status)
    {
        _validator.TestValidate(Valid() with { TaskStatus = status })
            .ShouldNotHaveValidationErrorFor(x => x.TaskStatus);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    [InlineData(-1)]
    public void TaskStatus_Undefined_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { TaskStatus = (TaskStatus)raw })
            .ShouldHaveValidationErrorFor(x => x.TaskStatus)
            .WithErrorMessage("حالة المهمة غير صالحة");
    }

    // ---------- Assigned user ----------

    // Expected to FAIL today: there is no rule on AssignedToUserId at all (Guid.Empty passes).
    [Fact]
    public void AssignedToUserId_Empty_Fails()
    {
        _validator.TestValidate(Valid() with { AssignedToUserId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.AssignedToUserId);
    }

    // ---------- Dates ----------

    [Fact]
    public void EndTime_BeforeStartTime_Fails()
    {
        _validator.TestValidate(Valid() with { StartTime = Start, EndTime = Start.AddDays(-1) })
            .ShouldHaveValidationErrorFor(x => x.EndTime)
            .WithErrorMessage("تاريخ الانتهاء يجب أن يكون أكبر من أو يساوي تاريخ البدء");
    }

    [Fact]
    public void EndTime_EqualToStartTime_Passes()
    {
        _validator.TestValidate(Valid() with { StartTime = Start, EndTime = Start })
            .ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    // The DB columns are "date" (no time part): the same day must be valid whatever the time-of-day.
    // Expected to FAIL today: full DateTime values are compared.
    [Fact]
    public void SameDay_EndTimeEarlierTimeOfDay_Passes()
    {
        var command = Valid() with
        {
            StartTime = new DateTime(2026, 11, 24, 10, 0, 0),
            EndTime = new DateTime(2026, 11, 24, 9, 0, 0)
        };

        _validator.TestValidate(command).ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    // ---------- Guid.Empty is invalid for every optional id, for every type ----------

    [Theory]
    [MemberData(nameof(AllCreatableTypes))]
    public void ParentTaskId_EmptyGuid_Fails_ForEveryType(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { ParentTaskId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId)
            .WithErrorMessage("معرف المهمة الأب غير صالح");
    }

    [Theory]
    [MemberData(nameof(AllCreatableTypes))]
    public void CampaignId_EmptyGuid_Fails_ForEveryType(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { CampaignId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.CampaignId)
            .WithErrorMessage("معرف الحملة غير صالح");
    }

    [Theory]
    [MemberData(nameof(AllCreatableTypes))]
    public void IssueId_EmptyGuid_Fails_ForEveryType(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { IssueId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.IssueId)
            .WithErrorMessage("معرف المشكلة غير صالح");
    }

    // ---------- Normal task relations ----------

    [Fact]
    public void Normal_WithParentTask_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Normal) with { ParentTaskId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId)
            .WithErrorMessage("المهمة العادية لا يجب أن تحتوي على مهمة أب");
    }

    [Fact]
    public void Normal_WithCampaign_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Normal) with { CampaignId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.CampaignId)
            .WithErrorMessage("المهمة العادية لا ترتبط بحملة");
    }

    [Fact]
    public void Normal_WithIssue_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Normal) with { IssueId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.IssueId)
            .WithErrorMessage("المهمة العادية لا ترتبط بمشكلة");
    }

    // ---------- Campaign task relations ----------

    [Fact]
    public void Campaign_WithoutCampaignId_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Campaign) with { CampaignId = null })
            .ShouldHaveValidationErrorFor(x => x.CampaignId)
            .WithErrorMessage("يجب تحديد الحملة لمهمة من نوع حملة");
    }

    [Fact]
    public void Campaign_WithEmptyGuidCampaignId_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Campaign) with { CampaignId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.CampaignId);
    }

    [Fact]
    public void Campaign_WithParentTask_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Campaign) with { ParentTaskId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId)
            .WithErrorMessage("مهمة الحملة لا يجب أن تحتوي على مهمة أب");
    }

    [Fact]
    public void Campaign_WithIssue_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Campaign) with { IssueId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.IssueId)
            .WithErrorMessage("مهمة الحملة لا ترتبط بمشكلة");
    }

    // ---------- Issue task relations ----------

    [Fact]
    public void Issue_WithoutIssueId_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Issue) with { IssueId = null })
            .ShouldHaveValidationErrorFor(x => x.IssueId)
            .WithErrorMessage("يجب تحديد المشكلة لمهمة من نوع مشكلة");
    }

    [Fact]
    public void Issue_WithEmptyGuidIssueId_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Issue) with { IssueId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.IssueId);
    }

    [Fact]
    public void Issue_WithParentTask_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Issue) with { ParentTaskId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId)
            .WithErrorMessage("مهمة المشكلة لا يجب أن تحتوي على مهمة أب");
    }

    [Fact]
    public void Issue_WithCampaign_Fails()
    {
        _validator.TestValidate(Valid(TaskType.Issue) with { CampaignId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.CampaignId)
            .WithErrorMessage("مهمة المشكلة لا ترتبط بحملة");
    }

    // ---------- Operational tasks (Contact / FollowUp / Confirmation / Placement) ----------

    [Theory]
    [MemberData(nameof(OperationalTypes))]
    public void Operational_WithoutParentTask_Fails(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { ParentTaskId = null })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId)
            .WithErrorMessage("يجب تحديد مهمة الحملة الرئيسية لهذا النوع من المهام");
    }

    [Theory]
    [MemberData(nameof(OperationalTypes))]
    public void Operational_WithEmptyGuidParentTask_Fails(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { ParentTaskId = Guid.Empty })
            .ShouldHaveValidationErrorFor(x => x.ParentTaskId);
    }

    [Theory]
    [MemberData(nameof(OperationalTypes))]
    public void Operational_WithCampaign_Fails(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { CampaignId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.CampaignId);
    }

    [Theory]
    [MemberData(nameof(OperationalTypes))]
    public void Operational_WithIssue_Fails(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { IssueId = Guid.NewGuid() })
            .ShouldHaveValidationErrorFor(x => x.IssueId)
            .WithErrorMessage("هذا النوع من المهام لا يرتبط بمشكلة");
    }

    // ---------- SubTasks ----------

    [Theory]
    [MemberData(nameof(TypesThatAllowSubTasks))]
    public void SubTasks_OnAllowedTypes_Pass(TaskType type)
    {
        var command = Valid(type) with { SubTasks = new() { Item(), Item() } };

        _validator.TestValidate(command).ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [MemberData(nameof(TypesThatDisallowSubTasks))]
    public void SubTasks_OnDisallowedTypes_Fail(TaskType type)
    {
        var command = Valid(type) with { SubTasks = new() { Item() } };

        _validator.TestValidate(command)
            .ShouldHaveValidationErrorFor(x => x.Type)
            .WithErrorMessage("المهام الفرعية مسموحة فقط لمهام: مشكلة، تواصل، متابعة، تثبيت، أو تسكين");
    }

    [Theory]
    [MemberData(nameof(TypesThatDisallowSubTasks))]
    public void SubTasks_EmptyList_OnDisallowedTypes_Passes(TaskType type)
    {
        _validator.TestValidate(Valid(type) with { SubTasks = new() })
            .ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void SubTask_EmptyContactId_Fails()
    {
        var command = Valid(TaskType.Contact) with
        {
            SubTasks = new() { new CreateSubTaskItemCommand(Guid.Empty, new() { Guid.NewGuid() }) }
        };

        _validator.TestValidate(command)
            .ShouldHaveValidationErrorFor("SubTasks[0].ContactId")
            .WithErrorMessage("يجب تحديد جهة الاتصال لكل مهمة فرعية");
    }

    [Fact]
    public void SubTask_EmptyStudentIds_Fails()
    {
        var command = Valid(TaskType.Contact) with
        {
            SubTasks = new() { new CreateSubTaskItemCommand(Guid.NewGuid(), new()) }
        };

        _validator.TestValidate(command)
            .ShouldHaveValidationErrorFor("SubTasks[0].StudentIds")
            .WithErrorMessage("يجب تحديد طالب واحد على الأقل لكل جهة اتصال");
    }

    [Fact]
    public void SubTask_NullStudentIds_OnNonIssue_Fails()
    {
        var command = Valid(TaskType.Contact) with
        {
            SubTasks = new() { new CreateSubTaskItemCommand(Guid.NewGuid(), null!) }
        };

        _validator.TestValidate(command).ShouldHaveValidationErrorFor("SubTasks[0].StudentIds");
    }

    // Expected to FAIL today: the Issue rule does `ids.Count` without a null check -> NullReferenceException
    // instead of a validation error.
    [Fact]
    public void SubTask_NullStudentIds_OnIssue_FailsWithoutThrowing()
    {
        var command = Valid(TaskType.Issue) with
        {
            SubTasks = new() { new CreateSubTaskItemCommand(Guid.NewGuid(), null!) }
        };

        TestValidationResult<CreateTaskCommand>? result = null;
        var ex = Record.Exception(() => result = _validator.TestValidate(command));

        Assert.Null(ex);
        result!.ShouldHaveValidationErrorFor("SubTasks[0].StudentIds");
    }

    // Expected to FAIL today: Guid.Empty inside StudentIds is never checked.
    [Fact]
    public void SubTask_EmptyGuidInsideStudentIds_Fails()
    {
        var command = Valid(TaskType.Contact) with
        {
            SubTasks = new() { new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid(), Guid.Empty }) }
        };

        _validator.TestValidate(command).ShouldHaveValidationErrorFor("SubTasks[0].StudentIds");
    }

    [Fact]
    public void Issue_SubTask_WithOneStudent_Passes()
    {
        var command = Valid(TaskType.Issue) with
        {
            SubTasks = new() { Item(students: 1) }
        };

        _validator.TestValidate(command).ShouldNotHaveAnyValidationErrors();
    }


    [Fact]
    public void Issue_SubTask_WithTwoStudents_Fails()
    {
        var command = Valid(TaskType.Issue) with { SubTasks = new() { Item(students: 2) } };

        _validator.TestValidate(command)
            .ShouldHaveValidationErrorFor("SubTasks[0].StudentIds")
            .WithErrorMessage("في مهمة المشكلة، يجب تحديد طالب واحد فقط لكل جهة اتصال");
    }

    [Fact]
    public void NonIssue_SubTask_WithManyStudents_Passes()
    {
        var command = Valid(TaskType.FollowUp) with { SubTasks = new() { Item(students: 5) } };

        _validator.TestValidate(command).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void SubTasks_ErrorIsReportedOnTheRightIndex()
    {
        var command = Valid(TaskType.Contact) with
        {
            SubTasks = new()
            {
                Item(),
                new CreateSubTaskItemCommand(Guid.Empty, new() { Guid.NewGuid() })
            }
        };

        var result = _validator.TestValidate(command);

        result.ShouldHaveValidationErrorFor("SubTasks[1].ContactId");
        result.ShouldNotHaveValidationErrorFor("SubTasks[0].ContactId");
    }

    // ---------- Several errors at once ----------

    [Fact]
    public void MultipleInvalidFields_ReportsEachOne()
    {
        var command = Valid(TaskType.Normal) with
        {
            Title = "",
            Description = new string('أ', 2001),
            TaskStatus = (TaskStatus)99,
            StartTime = Start,
            EndTime = Start.AddDays(-3),
            ParentTaskId = Guid.NewGuid()
        };

        var result = _validator.TestValidate(command);

        result.ShouldHaveValidationErrorFor(x => x.Title);
        result.ShouldHaveValidationErrorFor(x => x.Description);
        result.ShouldHaveValidationErrorFor(x => x.TaskStatus);
        result.ShouldHaveValidationErrorFor(x => x.EndTime);
        result.ShouldHaveValidationErrorFor(x => x.ParentTaskId);
    }
}