using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CRM.AlMohtaref.Api.BackgroundJobs;

public class AutoImportContactsJob(IServiceScopeFactory scopeFactory, ILogger<AutoImportContactsJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));

        do
        {
            try
            {
                logger.LogInformation("بدء عملية استيراد جهات الاتصال التلقائية");

                using var scope = scopeFactory.CreateScope();
                var sender = scope.ServiceProvider.GetRequiredService<ISender>();

                await sender.Send(new ImportContactsCommand(null), stoppingToken);

                logger.LogInformation("تمت عملية الاستيراد التلقائية بنجاح");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "حدث خطأ أثناء الاستيراد التلقائي لجهات الاتصال");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
