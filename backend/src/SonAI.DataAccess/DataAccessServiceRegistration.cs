using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SonAI.DataAccess.Concrete.EntityFramework;

namespace SonAI.DataAccess;

public static class DataAccessServiceRegistration
{
    public static IServiceCollection AddDataAccessServices(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<SonAIContext>(o => o.UseNpgsql(connectionString));

        // "Sök-tak": I...Dal arayüzünü uygulayan her Ef...Dal sınıfı otomatik kaydedilir.
        var types = typeof(SonAIContext).Assembly.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } && t.Name.EndsWith("Dal"));
        foreach (var impl in types)
        foreach (var itf in impl.GetInterfaces().Where(i => i.Name == "I" + impl.Name[2..]))
            services.AddScoped(itf, impl);

        return services;
    }
}
