using CRM.AlMohtaref.Application.Common.Interfaces.Services;
using CRM.AlMohtaref.Application.Common.Services;
using CRM.AlMohtaref.Application.Interfaces.Common;
using CRM.AlMohtaref.Application.Interfaces.Repositories;
using CRM.AlMohtaref.Application.Interfaces.Services;
//using CRM.AlMohtaref.Infrastructure.Services.BackgroundServices;
using CRM.AlMohtaref.Infrastructure.Data;
using CRM.AlMohtaref.Infrastructure.Import;
using CRM.AlMohtaref.Infrastructure.Repositories;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices;
using CRM.AlMohtaref.Infrastructure.Services.ExternalServices.ContactImport;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Runtime.CompilerServices;


namespace CRM.AlMohtaref.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        services.AddHttpContextAccessor();

        services.AddDbContext<AppDbContext>(options =>
        {
            options.UseSqlServer(
                connectionString,
                sql => sql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)
            );

            options.LogTo(Console.WriteLine, LogLevel.Information);
        });

        AddRepositories(services);
        AddServices(services , configuration);

        return services;
    }

    private static IServiceCollection AddRepositories(this IServiceCollection services)
    {
        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<ILookupRepository, LookupRepository>();
        services.AddScoped<IContactRepository, ContactRepository>();
        services.AddScoped<IDashboardRepository, DashboardRepository>();
        services.AddScoped<ICampaignRepository, CampaignRepository>();
        services.AddScoped<IQuestionSheetRepository, QuestionSheetRepository>();
        services.AddScoped<IQuestionConfigurationRepository, QuestionConfigurationRepository>();
        services.AddScoped<IOptionRepository, OptionRepository>();
        services.AddScoped<IOptionSetRepository, OptionSetRepository>();
        services.AddScoped<INoteRepository, NoteRepository>();
        services.AddScoped<ITagRepository, TagRepository>();
        services.AddScoped<IUserRefreshTokenRepository, UserRefreshTokenRepository>();
        services.AddScoped<ISheetRepository, SheetRepository>();
        services.AddScoped<IQuestionRepository, QuestionRepository>();
        services.AddScoped<ITagRepository, TagRepository>();
        services.AddScoped<ITaskRepository, TaskRepository>();
        services.AddScoped<ICampaignLeadRepository, CampaignLeadRepository>();
        services.AddScoped<IIssueRepository, IssueRepository>();
        services.AddScoped<ICampaignLeadRepository, CampaignLeadRepository>();
        services.AddScoped<IEnrollmentRepository, EnrollmentRepository>();
        services.AddScoped<IStudentRepository, StudentRepository>();
        services.AddScoped<IDashboardRepository, DashboardRepository>();

        return services;
    }

    private static IServiceCollection AddServices(this IServiceCollection services , IConfiguration configuration)
    {
        services.AddScoped<IPasswordHasher, PasswordHasher>();
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddSingleton<IOptionSetHashService, OptionSetHashService>();
        services.AddScoped<ISheetMappingService, SheetMappingService>();
        services.AddSingleton<IFieldBinder, FieldBinder>();
        services.AddScoped<ISheetRowParser, SheetRowParser>();
        services.AddScoped<IContactResolver, ContactResolver>();
        services.AddScoped<IStudentStatusUpdateService, StudentStatusUpdateService>();
        // Disabled for now until the notification system is implemented.
        // Once notifications are ready, this job will be enabled and linked to fetch data and notify the Sales Manager for lead distribution.
        //services.AddHostedService<AutoImportContactsJob>();
        services.AddScoped<IContactsImportService, ContactsImportService>();
        services.AddScoped<ITaskDistributionService, TaskDistributionService>();
        services.Configure<GoogleSheetsSettings>(
        configuration.GetSection(GoogleSheetsSettings.SectionName));

        services.AddSingleton<IGoogleSheetsService, GoogleSheetsService>();

        return services;
    }
}