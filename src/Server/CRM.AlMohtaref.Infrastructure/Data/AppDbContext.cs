using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Campaigns;
using CRM.AlMohtaref.Domain.Entities.Contacts;
using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Entities.Forms;
using CRM.AlMohtaref.Domain.Entities.Users;
using Microsoft.EntityFrameworkCore;
using CRM.AlMohtaref.Application.Interfaces.Common;
using Task = CRM.AlMohtaref.Domain.Entities.Tasks.Task;
using CRM.AlMohtaref.Application.Interfaces;
using CRM.AlMohtaref.Domain.Entities.Students;
using CRM.AlMohtaref.Domain.Entities.Tags;

namespace CRM.AlMohtaref.Infrastructure.Data;

public class AppDbContext : DbContext, IUnitOfWork
{
    public DbSet<User> Users { get; set; }

    public DbSet<UserPermission> UserPermissions { get; set; }

    public DbSet<Department> Departments { get; set; }

    public DbSet<Contact> Contacts { get; set; }

    public DbSet<Tag> Tags { get; set; }

    public DbSet<Track> Tracks { get; set; }

    public DbSet<Campaign> Campaigns { get; set; }

    public DbSet<Platform> Platforms { get; set; } = null!;

    public DbSet<PlatformCampaign> PlatformCampaigns { get; set; } = null!;

    public DbSet<Field> Fields { get; set; } = null!;

    public DbSet<QuestionConfiguration> QuestionConfigurations { get; set; } = null!;

    public DbSet<Question> Questions { get; set; } = null!;

    public DbSet<Option> Options { get; set; } = null!;

    public DbSet<OptionTag> OptionTags { get; set; } = null!;

    public DbSet<OptionSet> OptionSets { get; set; } = null!;

    public DbSet<OptionSetItem> OptionSetItems { get; set; } = null!;

    public DbSet<QuestionSheet> QuestionSheets { get; set; } = null!;

    public DbSet<UserRefreshToken> userRefreshTokens { get; set; } = null!;

    public DbSet<CampaignLead> CampaignLeads { get; set; }

    public DbSet<Note> Notes { get; set; }


    public DbSet<Course> Courses { get; set; }

    public DbSet<Enrollment> Enrollments { get; set; }

    public DbSet<Payment> Payments { get; set; }

    public DbSet<Student> Students { get; set; }

    public DbSet<Task> Tasks { get; set; }

    public DbSet<Issue> Issues { get; set; }


    public DbSet<CampaignLead> campaignLeads { get; set; }

    public DbSet<Sheet> Sheets { get; set; }


    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}