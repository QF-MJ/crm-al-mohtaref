using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using CRM.AlMohtaref.Domain.Entities.Students;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories
{
    public interface ICourseRepository
    {
        Task<bool> IsExistAsync(string name , Guid campaignId , CancellationToken cancellationToken);

        Task Add(Course course, CancellationToken cancellationToken);
    }
}
