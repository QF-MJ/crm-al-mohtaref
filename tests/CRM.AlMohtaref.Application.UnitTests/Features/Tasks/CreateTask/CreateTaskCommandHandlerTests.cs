using CRM.AlMohtaref.Application.Common.Exceptions;
using CRM.AlMohtaref.Application.Features.Tasks.CreateTask;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
using CRM.AlMohtaref.Domain.Enums;
using Moq;
using static CRM.AlMohtaref.Application.Interfaces.Repositories.IIssueRepository;
using Campaign = CRM.AlMohtaref.Domain.Entities.Campaigns.Campaign;
using Issue = CRM.AlMohtaref.Domain.Entities.Issues.Issue;
using TaskEntity = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using TaskStatus = CRM.AlMohtaref.Domain.Enums.TaskStatus;
using TaskType = CRM.AlMohtaref.Domain.Enums.TaskType;
using UserPermission = CRM.AlMohtaref.Domain.Entities.Users.UserPermission;

namespace CRM.AlMohtaref.Application.UnitTests.Features.Tasks.CreateTask;

// Handler = business rules only: department permissions per type, assignee existence/ownership,
// parent must be a campaign task, campaign/issue linking, sub-tasks creation, persistence.
// Input-shape rules belong to the validator and are NOT retested here.
public class CreateTaskCommandHandlerTests
{
    private readonly Mock<ITaskRepository> _tasks = new();
    private readonly Mock<ICampaignRepository> _campaigns = new();
    private readonly Mock<IIssueRepository> _issues = new();
    private readonly Mock<IContactRepository> _contacts = new();
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<ICurrentUserService> _currentUser = new();
    private readonly Mock<IUnitOfWork> _uow = new();
    private readonly Mock<ICampaignLeadRepository> _lead = new();
    private readonly CreateTaskCommandHandler _handler;

    private readonly Guid _callerId = Guid.NewGuid();
    private readonly Guid _otherUserId = Guid.NewGuid();
    private readonly Guid _parentId = Guid.NewGuid();
    private readonly Guid _campaignId = Guid.NewGuid();
    private readonly Guid _issueId = Guid.NewGuid();

    private readonly List<UserPermission> _permissions = new();
    private readonly List<TaskEntity> _added = new();

    private Campaign _campaign;
    private IssueWithAssignee _issue;

    private static readonly DateTime Start = new(2026, 11, 24);
    private static readonly DateTime End = new(2026, 11, 30);

    public CreateTaskCommandHandlerTests()
    {
        _handler = new CreateTaskCommandHandler(
            _tasks.Object, _campaigns.Object, _issues.Object,
            _contacts.Object, _users.Object, _lead.Object, _currentUser.Object, _uow.Object);

        _currentUser.SetupGet(c => c.UserId).Returns(_callerId);
        _currentUser.SetupGet(c => c.Permissions).Returns(_permissions);

        _users.Setup(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>())).ReturnsAsync(true);

        _tasks.Setup(r => r.IsCampaignTaskAsync(_parentId, It.IsAny<CancellationToken>())).ReturnsAsync(true);
        _tasks.Setup(r => r.Add(It.IsAny<TaskEntity>())).Callback<TaskEntity>(t => _added.Add(t));

        _campaign = NewCampaign(linked: false);
        _issue = NewIssue(linked: false);
        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>())).ReturnsAsync(_campaign);
        _issues.Setup(r => r.GetByIdAsync(_issueId, It.IsAny<CancellationToken>())).ReturnsAsync(_issue);

        _contacts
            .Setup(r => r.ValidateContactsWithStudentsAsync(
                It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
    }

    // ---------- Entity factories ----------

    private static Campaign NewCampaign(bool linked)
    {
        var campaign = new Campaign(Guid.NewGuid(), "حملة", Guid.NewGuid(), Guid.NewGuid(), CampaignStatus.New);

        if (linked)
            campaign.AssignTask(Guid.NewGuid());

        return campaign;
    }

    // An unlinked issue has TaskId == Guid.Empty (that is what the handler checks).
    private static IssueWithAssignee NewIssue(bool linked) =>
        new IssueWithAssignee(new Issue("مشكلة", null, linked ? Guid.NewGuid() : Guid.Empty, Guid.NewGuid()), null);

    // ---------- Helpers ----------

    private static bool IsOperational(TaskType t) =>
        t is TaskType.Contact or TaskType.FollowUp or TaskType.Confirmation or TaskType.Placement;

    private CreateTaskCommand Cmd(TaskType type = TaskType.Normal, Guid? assignedTo = null) => new(
        Title: "متابعة العملاء",
        Description: "وصف المهمة",
        Type: type,
        TaskStatus: TaskStatus.InProgress,
        StartTime: Start,
        EndTime: End,
        AssignedToUserId: assignedTo ?? _callerId,
        ParentTaskId: IsOperational(type) ? _parentId : null,
        CampaignId: type == TaskType.Campaign ? _campaignId : null,
        IssueId: type == TaskType.Issue ? _issueId : null,
        SubTasks: null);

    private void GivenDepartmentManager(string department) =>
        _currentUser.Setup(c => c.IsDepartmentManager(department)).Returns(true);

    private void GivenAdministrationManager() =>
        _currentUser.Setup(c => c.IsAdministrationManager()).Returns(true);

    private void AssertNothingPersisted()
    {
        _tasks.Verify(r => r.Add(It.IsAny<TaskEntity>()), Times.Never);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    public static IEnumerable<object[]> TypeAndRequiredDepartment() => new[]
    {
        new object[] { TaskType.Campaign, "التسويق" },
        new object[] { TaskType.Issue, "خدمة العملاء" },
        new object[] { TaskType.Contact, "المبيعات" },
        new object[] { TaskType.FollowUp, "المبيعات" },
        new object[] { TaskType.Confirmation, "المبيعات" },
        new object[] { TaskType.Placement, "المبيعات" },
    };

    public static IEnumerable<object[]> AllCreatableTypes() =>
        Enum.GetValues<TaskType>().Where(t => t != TaskType.SubTask).Select(t => new object[] { t });

    // ================= Department permissions per task type =================

    [Fact]
    public async Task Normal_AnyUser_Allowed_WithoutAnyManagerCheck()
    {
        var id = await _handler.Handle(Cmd(TaskType.Normal), default);

        Assert.NotEqual(Guid.Empty, id);
        _currentUser.Verify(c => c.IsDepartmentManager(It.IsAny<string>()), Times.Never);
    }

    [Theory]
    [MemberData(nameof(TypeAndRequiredDepartment))]
    public async Task RequiredDepartmentManager_IsAllowed(TaskType type, string department)
    {
        GivenDepartmentManager(department);

        var id = await _handler.Handle(Cmd(type), default);

        Assert.Equal(_added.Single(t => t.TaskType == type).Id, id);
    }

    [Theory]
    [MemberData(nameof(TypeAndRequiredDepartment))]
    public async Task ManagerOfAnyOtherDepartment_IsForbidden(TaskType type, string requiredDepartment)
    {
        _currentUser
            .Setup(c => c.IsDepartmentManager(It.Is<string>(d => d != requiredDepartment)))
            .Returns(true);

        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(type), default));

        AssertNothingPersisted();
    }

    [Theory]
    [MemberData(nameof(TypeAndRequiredDepartment))]
    public async Task NonManager_IsForbidden(TaskType type, string _)
    {
        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(type), default));

        AssertNothingPersisted();
    }

    [Theory]
    [MemberData(nameof(AllCreatableTypes))]
    public async Task AdministrationManager_CanCreateEveryType(TaskType type)
    {
        GivenAdministrationManager();

        var id = await _handler.Handle(Cmd(type), default);

        Assert.NotEqual(Guid.Empty, id);
        _currentUser.Verify(c => c.IsDepartmentManager(It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task PermissionCheck_HappensBeforeAnyRepositoryAccess()
    {
        await Assert.ThrowsAsync<ForbiddenException>(() => _handler.Handle(Cmd(TaskType.Campaign), default));

        _users.Verify(r => r.ExistsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _campaigns.Verify(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    // ================= Assigned user: existence + ownership =================

    [Fact]
    public async Task AssignedUser_NotFound_ThrowsNotFound()
    {
        _users.Setup(r => r.ExistsAsync(_otherUserId, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        var ex = await Assert.ThrowsAsync<NotFoundException>(
            () => _handler.Handle(Cmd(assignedTo: _otherUserId), default));

        Assert.Contains(_otherUserId.ToString(), ex.Message);
        AssertNothingPersisted();
    }

    [Fact]
    public async Task AssignedUser_NotFound_DoesNotCheckOwnership()
    {
        _users.Setup(r => r.ExistsAsync(_otherUserId, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<NotFoundException>(
            () => _handler.Handle(Cmd(assignedTo: _otherUserId), default));

        _users.Verify(r => r.IsManagerOfUserAsync(
            It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AssignToSelf_IsAllowed_WithoutManagerCheck()
    {
        await _handler.Handle(Cmd(assignedTo: _callerId), default);

        _users.Verify(r => r.IsManagerOfUserAsync(
            It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
        Assert.Single(_added);
    }

    [Fact]
    public async Task AssignToOther_AdministrationManager_IsAllowed_WithoutManagerOfUserCheck()
    {
        GivenAdministrationManager();

        await _handler.Handle(Cmd(assignedTo: _otherUserId), default);

        _users.Verify(r => r.IsManagerOfUserAsync(
            It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
        Assert.Single(_added);
    }

    [Fact]
    public async Task AssignToOther_ManagerOfThatUser_IsAllowed()
    {
        _users.Setup(r => r.IsManagerOfUserAsync(_otherUserId, _permissions, It.IsAny<CancellationToken>()))
              .ReturnsAsync(true);

        await _handler.Handle(Cmd(assignedTo: _otherUserId), default);

        Assert.Single(_added);
    }

    [Fact]
    public async Task AssignToOther_NotManagerOfThatUser_IsForbidden()
    {
        _users.Setup(r => r.IsManagerOfUserAsync(_otherUserId, _permissions, It.IsAny<CancellationToken>()))
              .ReturnsAsync(false);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(
            () => _handler.Handle(Cmd(assignedTo: _otherUserId), default));

        Assert.Contains(_otherUserId.ToString(), ex.Message);
        AssertNothingPersisted();
    }

    [Fact]
    public async Task AssignToOther_CallerHasNoPermissionsList_IsForbidden()
    {
        _currentUser.SetupGet(c => c.Permissions).Returns((List<UserPermission>)null!);

        await Assert.ThrowsAsync<ForbiddenException>(
            () => _handler.Handle(Cmd(assignedTo: _otherUserId), default));

        _users.Verify(r => r.IsManagerOfUserAsync(
            It.IsAny<Guid>(), It.IsAny<List<UserPermission>>(), It.IsAny<CancellationToken>()), Times.Never);
        AssertNothingPersisted();
    }

    // ================= Parent task must be a campaign task =================

    [Fact]
    public async Task ParentTask_NotACampaignTask_ThrowsBadRequest()
    {
        GivenDepartmentManager("المبيعات");
        _tasks.Setup(r => r.IsCampaignTaskAsync(_parentId, It.IsAny<CancellationToken>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(TaskType.Contact), default));

        AssertNothingPersisted();
    }

    [Fact]
    public async Task ParentTask_CampaignTask_IsLinkedToCreatedTask()
    {
        GivenDepartmentManager("المبيعات");

        await _handler.Handle(Cmd(TaskType.Contact), default);

        Assert.Equal(_parentId, _added.Single().ParentTaskId);
    }

    [Fact]
    public async Task NoParentTask_DoesNotQueryCampaignTask()
    {
        await _handler.Handle(Cmd(TaskType.Normal), default);

        _tasks.Verify(r => r.IsCampaignTaskAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    // ================= Created task =================

    [Fact]
    public async Task CreatedTask_CopiesCommandFields_AndUsesCallerAsCreator()
    {
        GivenAdministrationManager();
        var command = Cmd(TaskType.Normal, assignedTo: _otherUserId);

        await _handler.Handle(command, default);

        var task = Assert.Single(_added);
        Assert.Equal(command.Title, task.Title);
        Assert.Equal(command.Description, task.Description);
        Assert.Equal(TaskType.Normal, task.TaskType);
        Assert.Equal(command.TaskStatus, task.TaskStatus);
        Assert.Equal(command.StartTime, task.StartTime);
        Assert.Equal(command.EndTime, task.EndTime);
        Assert.Equal(_callerId, task.CreatedByUserId);
        Assert.Equal(_otherUserId, task.AssignedToUserId);
        Assert.Null(task.ParentTaskId);
    }

    [Fact]
    public async Task Success_ReturnsCreatedTaskId_AndSavesOnce()
    {
        var id = await _handler.Handle(Cmd(), default);

        Assert.NotEqual(Guid.Empty, id);
        Assert.Equal(_added.Single().Id, id);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task NormalTask_DoesNotTouchCampaignIssueOrContactRepositories()
    {
        await _handler.Handle(Cmd(TaskType.Normal), default);

        _campaigns.Verify(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _issues.Verify(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        _contacts.Verify(r => r.ValidateContactsWithStudentsAsync(
            It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task PassesCancellationTokenToRepositoriesAndUnitOfWork()
    {
        using var cts = new CancellationTokenSource();

        await _handler.Handle(Cmd(), cts.Token);

        _users.Verify(r => r.ExistsAsync(_callerId, cts.Token), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(cts.Token), Times.Once);
    }

    // ================= Campaign task =================

    [Fact]
    public async Task Campaign_NotFound_ThrowsNotFound()
    {
        GivenDepartmentManager("التسويق");
        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>()))
                  .ReturnsAsync((Campaign?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Cmd(TaskType.Campaign), default));

        Assert.Contains(_campaignId.ToString(), ex.Message);
        AssertNothingPersisted();
    }

    [Fact]
    public async Task Campaign_AlreadyLinkedToTask_ThrowsBadRequest()
    {
        GivenDepartmentManager("التسويق");
        _campaigns.Setup(r => r.GetByIdAsync(_campaignId, It.IsAny<CancellationToken>()))
                  .ReturnsAsync(NewCampaign(linked: true));

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(TaskType.Campaign), default));

        AssertNothingPersisted();
    }

    [Fact]
    public async Task Campaign_Success_LinksCampaignToCreatedTask()
    {
        GivenDepartmentManager("التسويق");

        var id = await _handler.Handle(Cmd(TaskType.Campaign), default);

        Assert.Equal(id, _campaign.TaskId);
        _issues.Verify(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    // ================= Issue task =================

    [Fact]
    public async Task Issue_NotFound_ThrowsNotFound()
    {
        GivenDepartmentManager("خدمة العملاء");
        _issues.Setup(r => r.GetByIdAsync(_issueId, It.IsAny<CancellationToken>()))
               .ReturnsAsync((IssueWithAssignee?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _handler.Handle(Cmd(TaskType.Issue), default));

        Assert.Contains(_issueId.ToString(), ex.Message);
        AssertNothingPersisted();
    }

    [Fact]
    public async Task Issue_AlreadyLinkedToTask_ThrowsBadRequest()
    {
        GivenDepartmentManager("خدمة العملاء");
        _issues.Setup(r => r.GetByIdAsync(_issueId, It.IsAny<CancellationToken>()))
               .ReturnsAsync(NewIssue(linked: true));

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(Cmd(TaskType.Issue), default));

        AssertNothingPersisted();
    }

    [Fact]
    public async Task Issue_NotLinkedYet_IsAccepted_AndLinkedToCreatedTask()
    {
        GivenDepartmentManager("خدمة العملاء");

        var id = await _handler.Handle(Cmd(TaskType.Issue), default);

        Assert.Equal(id, _issue.Issue.TaskId);
        _campaigns.Verify(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    // ================= Sub-tasks =================

    private CreateTaskCommand CmdWithSubTasks(params CreateSubTaskItemCommand[] items)
    {
        GivenDepartmentManager("المبيعات");
        return Cmd(TaskType.Contact) with { SubTasks = items.ToList() };
    }

    [Fact]
    public async Task SubTasks_Null_DoNotValidateContacts_AndCreateOnlyTheTask()
    {
        GivenDepartmentManager("المبيعات");

        await _handler.Handle(Cmd(TaskType.Contact), default);

        _contacts.Verify(r => r.ValidateContactsWithStudentsAsync(
            It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()), Times.Never);
        Assert.Single(_added);
    }

    [Fact]
    public async Task SubTasks_Empty_DoNotValidateContacts_AndCreateOnlyTheTask()
    {
        GivenDepartmentManager("المبيعات");
        var command = Cmd(TaskType.Contact) with { SubTasks = new() };

        await _handler.Handle(command, default);

        _contacts.Verify(r => r.ValidateContactsWithStudentsAsync(
            It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()), Times.Never);
        Assert.Single(_added);
    }

    [Fact]
    public async Task SubTasks_ContactsValidation_ReceivesStudentsGroupedByContact_WithoutDuplicates()
    {
        Dictionary<Guid, List<Guid>>? received = null;
        _contacts
            .Setup(r => r.ValidateContactsWithStudentsAsync(
                It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()))
            .Callback<Dictionary<Guid, List<Guid>>, CancellationToken>((m, _) => received = m)
            .ReturnsAsync(true);

        Guid c1 = Guid.NewGuid(), c2 = Guid.NewGuid();
        Guid s1 = Guid.NewGuid(), s2 = Guid.NewGuid(), s3 = Guid.NewGuid(), s4 = Guid.NewGuid();

        await _handler.Handle(CmdWithSubTasks(
            new CreateSubTaskItemCommand(c1, new() { s1, s2 }),
            new CreateSubTaskItemCommand(c1, new() { s2, s3 }),
            new CreateSubTaskItemCommand(c2, new() { s4 })), default);

        Assert.NotNull(received);
        Assert.Equal(2, received!.Count);
        Assert.Equal(new[] { s1, s2, s3 }.OrderBy(x => x), received[c1].OrderBy(x => x));
        Assert.Equal(new[] { s4 }, received[c2]);

        static bool Capture(Dictionary<Guid, List<Guid>> m, ref Dictionary<Guid, List<Guid>>? target)
        {
            target = m;
            return true;
        }
    }

    [Fact]
    public async Task SubTasks_InvalidContactsOrStudents_ThrowsBadRequest_AndPersistsNothing()
    {
        _contacts
            .Setup(r => r.ValidateContactsWithStudentsAsync(
                It.IsAny<Dictionary<Guid, List<Guid>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var command = CmdWithSubTasks(new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() }));

        await Assert.ThrowsAsync<BadRequestException>(() => _handler.Handle(command, default));

        AssertNothingPersisted();
    }

    [Fact]
    public async Task SubTasks_CreateOneSubTaskPerItem_AndTheParentTask()
    {
        var command = CmdWithSubTasks(
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() }),
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid(), Guid.NewGuid() }),
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() }));

        await _handler.Handle(command, default);

        Assert.Equal(4, _added.Count);
        Assert.Equal(3, _added.Count(t => t.TaskType == TaskType.SubTask));
        Assert.Single(_added, t => t.TaskType == TaskType.Contact);
    }

    [Fact]
    public async Task SubTasks_AreLinkedToCreatedTask_AndInheritItsData()
    {
        GivenAdministrationManager();
        var command = CmdWithSubTasks(
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() })) with
        {
            AssignedToUserId = _otherUserId
        };

        var id = await _handler.Handle(command, default);

        var parent = _added.Single(t => t.TaskType == TaskType.Contact);
        var sub = _added.Single(t => t.TaskType == TaskType.SubTask);

        Assert.Equal(id, parent.Id);
        Assert.Equal(parent.Id, sub.ParentTaskId);
        Assert.NotEqual(parent.Id, sub.Id);
        Assert.Equal(command.Title, sub.Title);
        Assert.Equal(command.Description, sub.Description);
        Assert.Equal(command.TaskStatus, sub.TaskStatus);
        Assert.Equal(command.StartTime, sub.StartTime);
        Assert.Equal(command.EndTime, sub.EndTime);
        Assert.Equal(_callerId, sub.CreatedByUserId);
        Assert.Equal(_otherUserId, sub.AssignedToUserId);
    }

    [Fact]
    public async Task SubTasks_EachOneGetsItsOwnStudents()
    {
        Guid s1 = Guid.NewGuid(), s2 = Guid.NewGuid(), s3 = Guid.NewGuid();
        var command = CmdWithSubTasks(
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { s1, s2 }),
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { s3 }));

        await _handler.Handle(command, default);

        var subs = _added.Where(t => t.TaskType == TaskType.SubTask).ToList();

        Assert.Contains(subs, s => s.StudentTasks.Select(x => x.StudentId).OrderBy(x => x)
            .SequenceEqual(new[] { s1, s2 }.OrderBy(x => x)));
        Assert.Contains(subs, s => s.StudentTasks.Select(x => x.StudentId).SequenceEqual(new[] { s3 }));
    }

    [Fact]
    public async Task SubTasks_Success_SavesOnce()
    {
        var command = CmdWithSubTasks(
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() }),
            new CreateSubTaskItemCommand(Guid.NewGuid(), new() { Guid.NewGuid() }));

        await _handler.Handle(command, default);

        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
