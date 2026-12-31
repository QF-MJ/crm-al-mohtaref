using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace CRM.AlMohtaref.Application.Features.Courses.Dtos
{
    public record CourseItemDTO(Guid id , string name , DateTime startTime , int Days) { }
}
