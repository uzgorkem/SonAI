using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SonAI.Business.Abstract;
using SonAI.Entities.DTOs;
using SonAI.Entities.Enums;

namespace SonAI.WebAPI.Controllers;

/// <summary>Girdi kataloğu: ilaç, gübre, tohum. Okuma herkese, ekleme/düzenleme/çıkarma mühendise.</summary>
[Authorize]
public class ProductsController(IProductService products) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] ProductType? type, [FromQuery] bool includeInactive = false) => FromResult(await products.GetListAsync(type, includeInactive));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => FromResult(await products.GetByIdAsync(id));
    [HttpPost, Authorize(Roles = "Engineer")] public async Task<IActionResult> Add(ProductUpsertDto dto) => FromResult(await products.AddAsync(dto));
    [HttpPut("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Update(int id, ProductUpsertDto dto) => FromResult(await products.UpdateAsync(id, dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Delete(int id) => FromResult(await products.DeleteAsync(id));
}

/// <summary>Çiftçi deposu (parti + son kullanma tarihi).</summary>
[Authorize]
public class StocksController(IStockService stocks) : ApiControllerBase
{
    public record QuantityDto(decimal Quantity);
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] int? userId) => FromResult(await stocks.GetListAsync(userId));
    [HttpPost] public async Task<IActionResult> Add(StockCreateDto dto) => FromResult(await stocks.AddAsync(dto));
    [HttpPut("{id:int}")] public async Task<IActionResult> Update(int id, QuantityDto dto) => FromResult(await stocks.UpdateQuantityAsync(id, dto.Quantity));
    [HttpDelete("{id:int}")] public async Task<IActionResult> Delete(int id) => FromResult(await stocks.DeleteAsync(id));
}

/// <summary>Reçete yaşam döngüsü ve sahadan uygulama bildirimi.</summary>
[Authorize]
public class PrescriptionsController(IPrescriptionService prescriptions, ITemplateService templates) : ApiControllerBase
{
    public record TemplateNameDto(string Name);
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] PrescriptionStatus? status, [FromQuery] int? fieldId) => FromResult(await prescriptions.GetListAsync(status, fieldId));
    [HttpGet("{id:int}")] public async Task<IActionResult> Get(int id) => FromResult(await prescriptions.GetByIdAsync(id));
    [HttpPost("check"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Check(PrescriptionCreateDto dto) => FromResult(await prescriptions.CheckAsync(dto));
    [HttpPost, Authorize(Roles = "Engineer")] public async Task<IActionResult> Create(PrescriptionCreateDto dto) => FromResult(await prescriptions.CreateAsync(dto));
    [HttpPost("{id:int}/approve"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Approve(int id) => FromResult(await prescriptions.ApproveAsync(id));
    [HttpPost("{id:int}/cancel"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Cancel(int id) => FromResult(await prescriptions.CancelAsync(id));
    [HttpDelete("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Delete(int id) => FromResult(await prescriptions.DeleteAsync(id));
    [HttpPost("{id:int}/applications")] public async Task<IActionResult> AddApplication(int id, ApplicationCreateDto dto) => FromResult(await prescriptions.AddApplicationAsync(id, dto));
    [HttpPost("{id:int}/template"), Authorize(Roles = "Engineer")] public async Task<IActionResult> SaveAsTemplate(int id, TemplateNameDto dto) => FromResult(await templates.CreateFromPrescriptionAsync(id, dto.Name));
}

[Authorize]
public class TemplatesController(ITemplateService templates) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] string? crop) => FromResult(await templates.GetListAsync(crop));
    [HttpPost, Authorize(Roles = "Engineer")] public async Task<IActionResult> Create(TemplateCreateDto dto) => FromResult(await templates.CreateAsync(dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Delete(int id) => FromResult(await templates.DeleteAsync(id));
}

/// <summary>Denetim izi (değişiklik geçmişi).</summary>
[Authorize(Roles = "Engineer")]
public class AuditController(IAuditService audit) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] string? entity, [FromQuery] int? entityId, [FromQuery] int take = 100) => FromResult(await audit.GetListAsync(entity, entityId, take));
}

/// <summary>Parsel bazlı PHI durumu ve uygulama karnesi.</summary>
[Authorize, Route("api/v1/fields")]
public class FieldComplianceController(IPrescriptionService prescriptions) : ApiControllerBase
{
    [HttpGet("{id:int}/phi")] public async Task<IActionResult> Phi(int id) => FromResult(await prescriptions.GetPhiStatusAsync(id));
    [HttpGet("{id:int}/scorecard")] public async Task<IActionResult> Scorecard(int id) => FromResult(await prescriptions.GetScorecardAsync(id));
}

/// <summary>Etken madde kütüphanesi. Okuma herkese, yönetim mühendise.</summary>
[Authorize]
public class ActiveIngredientsController(IActiveIngredientService ingredients) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList() => FromResult(await ingredients.GetListAsync());
    [HttpPost, Authorize(Roles = "Engineer")] public async Task<IActionResult> Add(ActiveIngredientUpsertDto dto) => FromResult(await ingredients.AddAsync(dto));
    [HttpPut("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Update(int id, ActiveIngredientUpsertDto dto) => FromResult(await ingredients.UpdateAsync(id, dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Engineer")] public async Task<IActionResult> Delete(int id) => FromResult(await ingredients.DeleteAsync(id));
}

/// <summary>Mahsul yönetimi (araziye bağlı ekim/hasat kayıtları). Yazma: arazi sahibi çiftçi.</summary>
[Authorize]
public class CropsController(IFieldCropService crops) : ApiControllerBase
{
    [HttpGet] public async Task<IActionResult> GetList([FromQuery] int? fieldId) => FromResult(await crops.GetListAsync(fieldId));
    [HttpPost, Authorize(Roles = "Farmer")] public async Task<IActionResult> Add(FieldCropUpsertDto dto) => FromResult(await crops.AddAsync(dto));
    [HttpPut("{id:int}"), Authorize(Roles = "Farmer")] public async Task<IActionResult> Update(int id, FieldCropUpsertDto dto) => FromResult(await crops.UpdateAsync(id, dto));
    [HttpDelete("{id:int}"), Authorize(Roles = "Farmer")] public async Task<IActionResult> Delete(int id) => FromResult(await crops.DeleteAsync(id));
}
