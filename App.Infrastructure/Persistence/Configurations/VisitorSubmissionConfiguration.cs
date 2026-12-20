using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;
using App.Domain.Entities;

namespace App.Infrastructure.Persistence.Configurations
{
    public class VisitorSubmissionConfiguration : IEntityTypeConfiguration<VisitorSubmission>
    {
        public void Configure(EntityTypeBuilder<VisitorSubmission> builder)
        {
            builder.ToTable("VisitorSubmissions");

            builder.Property(v => v.FullName)
                .IsRequired()
                .HasMaxLength(150);

            builder.Property(v => v.Phone)
                .IsRequired()
                .HasMaxLength(30);

            builder.Property(v => v.Email)
                .HasMaxLength(255);

            builder.Property(v => v.BuildingName)
                .HasMaxLength(150);

            builder.Property(v => v.TypologyInterest)
                .HasMaxLength(150);

            builder.Property(v => v.Message)
                .HasMaxLength(2000);

            builder.Property(v => v.PreferredTimeSlot)
                .HasMaxLength(50);

            builder.Property(v => v.AdminNotes)
                .HasMaxLength(1000);

            builder.Property(v => v.IpAddress)
                .HasMaxLength(45);

            builder.Property(v => v.UserAgent)
                .HasMaxLength(500);

            builder.Property(v => v.Type)
                .HasConversion<int>()
                .IsRequired();

            builder.Property(v => v.Status)
                .HasConversion<int>()
                .IsRequired();

            builder.HasIndex(v => v.Status);
            builder.HasIndex(v => v.IsRead);
            builder.HasIndex(v => v.CreatedAt);
        }
    }
}