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
    public class FacilityMapping : EntityTypeConfiguration<Facility>
    {
        public override void Configure(EntityTypeBuilder<Facility> builder)
        {
            base.Configure(builder);
        }
    }
}
