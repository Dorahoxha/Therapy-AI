using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend_Net.Mappings
{
    public class MoodQuestionOptionMapping : EntityTypeConfiguration<MoodQuestionOption>
    {
        public override void Configure(EntityTypeBuilder<MoodQuestionOption> builder)
        {
            base.Configure(builder);

            builder.ToTable("MoodQuestionOptions");

            builder.HasKey(o => o.Id);

            builder.Property(o => o.Text)
                   .IsRequired()
                   .HasMaxLength(200);

            builder.Property(o => o.Value).IsRequired();
            builder.Property(o => o.DisplayOrder).IsRequired();
        }
    }
}
