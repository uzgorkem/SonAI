using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using SonAI.Business.AI;
using SonAI.Business.Security;
using SonAI.Business.Weather;

namespace SonAI.Business;

public static class BusinessServiceRegistration
{
    public static IServiceCollection AddBusinessServices(this IServiceCollection services, TokenOptions tokenOptions, SonAI.Business.Geo.GeoOptions? geoOptions = null, SonAI.Business.Market.MarketOptions? marketOptions = null, SonAI.Business.Satellite.SatelliteOptions? satelliteOptions = null, SonAI.Business.Planning.PushOptions? pushOptions = null)
    {
        var asm = typeof(BusinessServiceRegistration).Assembly;

        // "Sök-tak": I...Service arayüzünü uygulayan her ...Manager otomatik kaydedilir.
        foreach (var impl in asm.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } && t.Name.EndsWith("Manager")))
        foreach (var itf in impl.GetInterfaces().Where(i => i.Name.EndsWith("Service")))
            services.AddScoped(itf, impl);

        // FluentValidation doğrulayıcıları (somut tipleriyle).
        foreach (var v in asm.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } && typeof(IValidator).IsAssignableFrom(t)))
            services.AddSingleton(v);

        services.AddSingleton(tokenOptions);
        services.AddSingleton<ITokenHelper, JwtTokenHelper>();
        services.AddMemoryCache();
        services.AddHttpClient<IWeatherService, OpenMeteoWeatherService>(c =>
        {
            c.BaseAddress = new Uri("https://api.open-meteo.com/");
            c.Timeout = TimeSpan.FromSeconds(8);
        });
        services.AddScoped<IDiseaseAnalyzer, DemoDiseaseAnalyzer>();
        var geo = geoOptions ?? new SonAI.Business.Geo.GeoOptions();
        services.AddSingleton(geo);
        services.AddHttpClient<SonAI.Business.Geo.IGeocoder, SonAI.Business.Geo.NominatimGeocoder>(c =>
        {
            c.BaseAddress = new Uri(geo.NominatimUrl);
            c.Timeout = TimeSpan.FromSeconds(6);
            c.DefaultRequestHeaders.UserAgent.ParseAdd(geo.UserAgent);
        });
        // Hal fiyatları: IMarketPriceProvider uygulayan her sınıf (sök-tak) kaydedilir.
        services.AddSingleton(marketOptions ?? new SonAI.Business.Market.MarketOptions());
        services.AddHttpClient("market", c =>
        {
            c.Timeout = TimeSpan.FromSeconds(10);
            c.DefaultRequestHeaders.UserAgent.ParseAdd(geo.UserAgent);
        });
        foreach (var prov in asm.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false } && typeof(SonAI.Business.Market.IMarketPriceProvider).IsAssignableFrom(t)))
            services.AddTransient(typeof(SonAI.Business.Market.IMarketPriceProvider), prov);
        // Tarla sağlığı: Sentinel-2 uydu verisi (Copernicus Data Space, ücretsiz katman).
        services.AddSingleton(satelliteOptions ?? new SonAI.Business.Satellite.SatelliteOptions());
        services.AddHttpClient<SonAI.Business.Satellite.SentinelHubClient>((sp, c) =>
        {
            c.BaseAddress = new Uri(sp.GetRequiredService<SonAI.Business.Satellite.SatelliteOptions>().ApiUrl);
            c.Timeout = TimeSpan.FromSeconds(60);
        });
        services.AddScoped<SonAI.Business.Satellite.SatelliteUpdater>();
        // Takvim, hatırlatıcılar ve telefon bildirimleri (Web Push).
        services.AddSingleton(pushOptions ?? new SonAI.Business.Planning.PushOptions());
        services.AddScoped<SonAI.Business.Planning.CalendarBuilder>();
        services.AddScoped<SonAI.Business.Planning.WebPushSender>();
        services.AddHttpClient("webpush", c => c.Timeout = TimeSpan.FromSeconds(15));
        return services;
    }
}
