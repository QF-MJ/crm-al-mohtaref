using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace CRM.AlMohtaref.Application.Interfaces.Repositories
{
    public interface IEnrolmentRepository
    {
         public Task<bool> IsExistAsync(Guid studentId, Guid courseId);
    }
}
