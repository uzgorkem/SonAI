using SonAI.Core.DataAccess;
using SonAI.Entities.Concrete;

namespace SonAI.DataAccess.Abstract;

// Her entity için bir Dal arayüzü. Özel sorgu gerekirse buraya metot eklenir.
public interface IUserDal : IEntityRepository<User> { }
public interface IFieldDal : IEntityRepository<Field> { }
public interface IFieldActivityDal : IEntityRepository<FieldActivity> { }
public interface IAlertDal : IEntityRepository<Alert> { }
public interface IDiseaseGuideDal : IEntityRepository<DiseaseGuide> { }
public interface IAiAnalysisDal : IEntityRepository<AiAnalysis> { }
public interface IQuestionDal : IEntityRepository<Question> { }
public interface ICommunityPostDal : IEntityRepository<CommunityPost> { }
public interface ICommunityReplyDal : IEntityRepository<CommunityReply> { }
public interface IProductDal : IEntityRepository<Product> { }
public interface IProductRegistrationDal : IEntityRepository<ProductRegistration> { }
public interface IStockItemDal : IEntityRepository<StockItem> { }
public interface IPrescriptionDal : IEntityRepository<Prescription> { }
public interface IPrescriptionTemplateDal : IEntityRepository<PrescriptionTemplate> { }
public interface IPrescriptionApplicationDal : IEntityRepository<PrescriptionApplication> { }
public interface IAuditLogDal : IEntityRepository<AuditLog> { }

public interface IFieldCropDal : IEntityRepository<FieldCrop> { }
public interface IActiveIngredientDal : IEntityRepository<ActiveIngredient> { }
public interface IConversationDal : IEntityRepository<Conversation> { }
public interface IChatMessageDal : IEntityRepository<ChatMessage> { }
public interface IGeoPlaceDal : IEntityRepository<GeoPlace> { }
public interface IFarmerFollowDal : IEntityRepository<FarmerFollow> { }
public interface IForumCategoryDal : IEntityRepository<ForumCategory> { }
public interface IForumTopicDal : IEntityRepository<ForumTopic> { }
public interface IForumReplyDal : IEntityRepository<ForumReply> { }
public interface IFieldSatelliteObservationDal : IEntityRepository<FieldSatelliteObservation> { }
public interface IFieldSatelliteSceneDal : IEntityRepository<FieldSatelliteScene> { }
public interface IFieldSatelliteStateDal : IEntityRepository<FieldSatelliteState> { }
public interface IReminderDal : IEntityRepository<Reminder> { }
public interface ISupportProgramDal : IEntityRepository<SupportProgram> { }
public interface IFarmProfileDal : IEntityRepository<FarmProfile> { }
public interface IInsurancePolicyDal : IEntityRepository<InsurancePolicy> { }
public interface IPushDeviceDal : IEntityRepository<PushDevice> { }
public interface INotificationLogDal : IEntityRepository<NotificationLog> { }
public interface ISystemSettingDal : IEntityRepository<SystemSetting> { }
