using CRM.AlMohtaref.Domain.Entities.Students;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CRM.AlMohtaref.Infrastructure.Data.Configurations.Students;

public sealed class CourseConfiguration : IEntityTypeConfiguration<Course>
{
    public void Configure(EntityTypeBuilder<Course> builder)
    {
        builder.ToTable("Courses");

        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(c => c.StartTime)
            .IsRequired();

        builder.Property(c => c.EndTime)
            .IsRequired();

        builder.Property(c => c.Fees)
            .IsRequired()
            .HasPrecision(18, 2);

        builder.Property(c => c.MaxCapacity)
            .IsRequired();

        builder.HasIndex(c => c.Name)
            .IsUnique();

        builder.HasOne(c => c.Track)
            .WithMany(t => t.Courses)
            .HasForeignKey(c => c.TrackId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(c => c.Campaign)
          .WithMany()
          .HasForeignKey(c => c.CampaignId)
          .IsRequired()
          .OnDelete(DeleteBehavior.Restrict);
    }
}
