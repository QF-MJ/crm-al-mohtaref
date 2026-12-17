using CRM.AlMohtaref.Application.Features.Contacts.ImportContacts;
using CRM.AlMohtaref.Application.Interfaces.Services;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CRM.AlMohtaref.Infrastructure.BackgroundService;

public class AutoImportContactsJob(IServiceScopeFactory scopeFactory, ILogger<AutoImportContactsJob> logger) : Microsoft.Extensions.Hosting.BackgroundService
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
                var currentUser = scope.ServiceProvider.GetRequiredService<ICurrentUserService>();
                var sender = scope.ServiceProvider.GetRequiredService<ISender>();

                using (currentUser.BeginSystemScope())
                {
                    await sender.Send(new ImportContactsCommand(null), stoppingToken);
                }

                logger.LogInformation("تمت عملية الاستيراد التلقائية بنجاح");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "فشلت عملية استيراد جهات الاتصال التلقائية");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
