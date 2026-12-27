using CRM.AlMohtaref.Domain.Entities.Issues;
using CRM.AlMohtaref.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CRM.AlMohtaref.Infrastructure.Data.Configurations.Issues;

public class IssueConfiguration : IEntityTypeConfiguration<Issue>
{
    public void Configure(EntityTypeBuilder<Issue> builder)
    {
        builder.ToTable("Issues", tableBuilder =>
        {
            tableBuilder.HasCheckConstraint(
                "CK_Issues_TaskType_IssueOnly",
                "[TaskType] = 2");
        });

        builder.HasKey(i => i.Id);

        builder.Property(i => i.Title)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(i => i.Description)
            .IsRequired(false)
            .HasMaxLength(2000);

        builder.Property(i => i.IssueStatus)
            .IsRequired()
            .HasConversion<int>();

        builder.Property(i => i.ResolutionNote)
            .IsRequired(false)
            .HasMaxLength(2000);

        builder.Property<TaskType>("TaskType")
            .HasDefaultValue(TaskType.Issue)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(i => i.TaskId)
            .IsRequired(false);

        builder.HasIndex(i => i.TaskId)
            .IsUnique()
            .HasFilter("[TaskId] IS NOT NULL");

        builder.HasOne(i => i.Task)
            .WithOne(t => t.Issue)
            .HasForeignKey<Issue>("TaskId", "TaskType")
            .HasPrincipalKey<Domain.Entities.Tasks.Task>(t => new { t.Id, t.TaskType })
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(i => i.CreatedByUser)
            .WithMany()
            .HasForeignKey(i => i.CreatedByUserId)
            .IsRequired()
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(i => i.CreatedByUserId);
        builder.HasIndex(i => i.IssueStatus);
    }
}
