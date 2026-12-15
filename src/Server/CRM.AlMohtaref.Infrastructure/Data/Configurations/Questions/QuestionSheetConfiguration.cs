using CRM.AlMohtaref.Domain.Entities.Questions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CRM.AlMohtaref.Infrastructure.Data.Configurations.Questions;

public sealed class QuestionSheetConfiguration : IEntityTypeConfiguration<QuestionSheet>
{
    public void Configure(EntityTypeBuilder<QuestionSheet> builder)
    {
        builder.ToTable("QuestionSheets");

        builder.HasKey(x => x.Id);

        builder.HasIndex(x => new { x.SheetId, x.QuestionId })
            .IsUnique();

        builder.HasOne(x => x.Question)
            .WithMany(q => q.QuestionSheets)
            .HasForeignKey(x => x.QuestionId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Sheet)
            .WithMany(s => s.QuestionSheets)
            .HasForeignKey(x => x.SheetId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Configuration)
            .WithMany(c => c.QuestionSheets)
            .HasForeignKey(x => x.ConfigurationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.OptionSet)
            .WithMany(s => s.QuestionSheets)
            .HasForeignKey(x => x.OptionSetId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
