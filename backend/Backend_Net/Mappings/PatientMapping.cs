using Backend_Net.Mappings;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Backend_Net.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Backend_Net.Mappings
{
    public class PatientMapping : EntityTypeConfiguration<Patient>
    {
        public override void Configure(EntityTypeBuilder<Patient> builder)
        {
            base.Configure(builder);

            builder.HasOne(p => p.AssignedPsychologist)
                   .WithMany()
                   .HasForeignKey(p => p.AssignedPsychologistId)
                   .OnDelete(DeleteBehavior.ClientSetNull); // SQL Server refuses SET NULL here (multiple cascade paths)
        }
    }
}

