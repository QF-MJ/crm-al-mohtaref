using CRM.AlMohtaref.Application.Features.Tasks.GetTasks;
using FluentValidation.TestHelper;
using TaskType = CRM.AlMohtaref.Domain.Entities.Tasks.TaskType;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.GetTasks;

public class GetTasksQueryValidatorTests
{
    private readonly GetTasksQueryValidator _validator = new();

    private static readonly DateTime Start = new(2026, 11, 24);

    private static GetTasksQuery Valid(int page = 1) => new(
        AssignedToUserId: Guid.NewGuid(),
        CreatedByUserId: null,
        PageNumber: page,
        Title: null,
        Type: null,
        StartTime: Start,
        EndTime: Start.AddDays(7),
        GroupBySubTask: false);

    [Fact]
    public void ValidQuery_HasNoErrors()
    {
        _validator.TestValidate(Valid()).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void FullyPopulatedQuery_HasNoErrors()
    {
        var query = Valid() with
        {
            CreatedByUserId = Guid.NewGuid(),
            Title = "\u0645\u062a\u0627\u0628\u0639\u0629",
            Type = TaskType.FollowUp,
            GroupBySubTask = true
        };
        _validator.TestValidate(query).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void OnlyCreatedByUserId_Passes()
    {
        var query = Valid() with { AssignedToUserId = null, CreatedByUserId = Guid.NewGuid() };
        _validator.TestValidate(query).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void BothAssignedToAndCreatedByNull_Fails()
    {
        var query = Valid() with { AssignedToUserId = null, CreatedByUserId = null };

        _validator.TestValidate(query)
            .ShouldHaveValidationErrorFor(x => x)
            .WithErrorMessage("\u064a\u062c\u0628 \u062a\u062d\u062f\u064a\u062f \u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0646\u0641\u0630 \u0623\u0648 \u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0646\u0634\u0626 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(int.MinValue)]
    public void PageNumber_NotPositive_Fails(int page)
    {
        _validator.TestValidate(Valid(page)).ShouldHaveValidationErrorFor(x => x.PageNumber);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(10_000)]
    public void PageNumber_Positive_Passes(int page)
    {
        _validator.TestValidate(Valid(page)).ShouldNotHaveValidationErrorFor(x => x.PageNumber);
    }

    [Fact]
    public void AssignedToUserId_Empty_Fails()
    {
        var query = Valid() with { AssignedToUserId = Guid.Empty };

        _validator.TestValidate(query)
            .ShouldHaveValidationErrorFor(x => x.AssignedToUserId)
            .WithErrorMessage("\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0646\u0641\u0630 \u063a\u064a\u0631 \u0635\u0627\u0644\u062d");
    }

    [Fact]
    public void CreatedByUserId_Empty_Fails()
    {
        var query = Valid() with { AssignedToUserId = null, CreatedByUserId = Guid.Empty };

        _validator.TestValidate(query)
            .ShouldHaveValidationErrorFor(x => x.CreatedByUserId)
            .WithErrorMessage("\u0645\u0639\u0631\u0641 \u0627\u0644\u0645\u0646\u0634\u0626 \u063a\u064a\u0631 \u0635\u0627\u0644\u062d");
    }

    [Fact]
    public void Title_Null_Passes()
    {
        _validator.TestValidate(Valid() with { Title = null })
            .ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    [Theory]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("     ")]
    [InlineData("\t\n")]
    public void Title_EmptyOrWhitespace_Fails(string title)
    {
        _validator.TestValidate(Valid() with { Title = title })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0647\u0645\u0629 \u0644\u0627 \u064a\u0645\u0643\u0646 \u0623\u0646 \u064a\u0643\u0648\u0646 \u0641\u0627\u0631\u063a\u0627\u064b");
    }

    [Fact]
    public void Title_Exactly200Chars_Passes()
    {
        _validator.TestValidate(Valid() with { Title = new string('\u0623', 200) })
            .ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    [Fact]
    public void Title_201Chars_Fails()
    {
        _validator.TestValidate(Valid() with { Title = new string('\u0623', 201) })
            .ShouldHaveValidationErrorFor(x => x.Title)
            .WithErrorMessage("\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0647\u0645\u0629 \u064a\u062c\u0628 \u0623\u0644\u0627 \u064a\u062a\u062c\u0627\u0648\u0632 200 \u062d\u0631\u0641");
    }

    [Fact]
    public void Title_NormalText_DoesNotTriggerWrongMessage()
    {
        _validator.TestValidate(Valid() with { Title = "\u0627\u062a\u0635\u0627\u0644 \u0628\u0627\u0644\u0639\u0645\u064a\u0644" })
            .ShouldNotHaveValidationErrorFor(x => x.Title);
    }

    public static IEnumerable<object[]> AllTaskTypes() =>
        Enum.GetValues<TaskType>()
            .Where(t => t != TaskType.SubTask)
            .Select(t => new object[] { t });

    [Theory]
    [MemberData(nameof(AllTaskTypes))]
    public void Type_EveryDefinedValue_Passes(TaskType type)
    {
        _validator.TestValidate(Valid() with { Type = type })
            .ShouldNotHaveValidationErrorFor(x => x.Type);
    }

    [Fact]
    public void Type_Null_Passes()
    {
        _validator.TestValidate(Valid() with { Type = null })
            .ShouldNotHaveValidationErrorFor(x => x.Type);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(9)]
    [InlineData(-1)]
    [InlineData(999)]
    public void Type_UndefinedValue_Fails(int raw)
    {
        _validator.TestValidate(Valid() with { Type = (TaskType)raw })
            .ShouldHaveValidationErrorFor(x => x.Type)
            .WithErrorMessage("\u0646\u0648\u0639 \u0627\u0644\u0645\u0647\u0645\u0629 \u063a\u064a\u0631 \u0635\u0627\u0644\u062d");
    }

    [Fact]
    public void EndTime_BeforeStartTime_Fails()
    {
        var query = Valid() with { StartTime = Start, EndTime = Start.AddDays(-1) };

        _validator.TestValidate(query)
            .ShouldHaveValidationErrorFor(x => x.EndTime)
            .WithErrorMessage("\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0646\u0647\u0627\u064a\u0629 \u064a\u062c\u0628 \u0623\u0646 \u064a\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0623\u0648 \u064a\u0633\u0627\u0648\u064a \u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0628\u062f\u0627\u064a\u0629");
    }

    [Fact]
    public void EndTime_EqualToStartTime_Passes()
    {
        var query = Valid() with { StartTime = Start, EndTime = Start };
        _validator.TestValidate(query).ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    [Fact]
    public void EndTime_AfterStartTime_Passes()
    {
        var query = Valid() with { StartTime = Start, EndTime = Start.AddDays(1) };
        _validator.TestValidate(query).ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    [Fact]
    public void SameDay_EndTimeEarlierTimeOfDay_Passes()
    {
        var query = Valid() with
        {
            StartTime = new DateTime(2026, 11, 24, 10, 0, 0),
            EndTime = new DateTime(2026, 11, 24, 9, 0, 0)
        };

        _validator.TestValidate(query).ShouldNotHaveValidationErrorFor(x => x.EndTime);
    }

    [Fact]
    public void StartTime_Null_Passes()
    {
        var query = Valid() with { StartTime = null, EndTime = Start };
        _validator.TestValidate(query).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void EndTime_Null_Passes()
    {
        var query = Valid() with { StartTime = Start, EndTime = null };
        _validator.TestValidate(query).ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void BothDates_Null_Passes()
    {
        var query = Valid() with { StartTime = null, EndTime = null };
        _validator.TestValidate(query).ShouldNotHaveAnyValidationErrors();
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void GroupBySubTask_AnyValue_Passes(bool group)
    {
        _validator.TestValidate(Valid() with { GroupBySubTask = group })
            .ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void MultipleInvalidFields_ReportsEachOne()
    {
        var query = Valid(page: 0) with
        {
            AssignedToUserId = Guid.Empty,
            CreatedByUserId = Guid.Empty,
            Title = " ",
            Type = (TaskType)99,
            StartTime = Start,
            EndTime = Start.AddDays(-5)
        };

        var result = _validator.TestValidate(query);

        result.ShouldHaveValidationErrorFor(x => x.PageNumber);
        result.ShouldHaveValidationErrorFor(x => x.AssignedToUserId);
        result.ShouldHaveValidationErrorFor(x => x.CreatedByUserId);
        result.ShouldHaveValidationErrorFor(x => x.Title);
        result.ShouldHaveValidationErrorFor(x => x.Type);
        result.ShouldHaveValidationErrorFor(x => x.EndTime);
    }

    [Fact]
    public void Type_SubTask_Fails()
    {
        _validator.TestValidate(Valid() with { Type = TaskType.SubTask })
            .ShouldHaveValidationErrorFor(x => x.Type)
            .WithErrorMessage("\u0644\u0627 \u064a\u0645\u0643\u0646 \u0627\u0644\u0641\u0644\u062a\u0631\u0629 \u0628\u0646\u0648\u0639 \u0645\u0647\u0645\u0629 \u0641\u0631\u0639\u064a\u0629");
    }
}
