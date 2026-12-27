using SonAI.Core.DataAccess.EntityFramework;
using SonAI.DataAccess.Abstract;
using SonAI.Entities.Concrete;

namespace SonAI.DataAccess.Concrete.EntityFramework;

// EF implementasyonları: sadece generic tabandan kalıtım. DI kaydı otomatik (bkz. DataAccessServiceRegistration).
public class EfUserDal(SonAIContext c) : EfEntityRepositoryBase<User, SonAIContext>(c), IUserDal { }
public class EfFieldDal(SonAIContext c) : EfEntityRepositoryBase<Field, SonAIContext>(c), IFieldDal { }
public class EfFieldActivityDal(SonAIContext c) : EfEntityRepositoryBase<FieldActivity, SonAIContext>(c), IFieldActivityDal { }
public class EfAlertDal(SonAIContext c) : EfEntityRepositoryBase<Alert, SonAIContext>(c), IAlertDal { }
public class EfDiseaseGuideDal(SonAIContext c) : EfEntityRepositoryBase<DiseaseGuide, SonAIContext>(c), IDiseaseGuideDal { }
public class EfAiAnalysisDal(SonAIContext c) : EfEntityRepositoryBase<AiAnalysis, SonAIContext>(c), IAiAnalysisDal { }
public class EfQuestionDal(SonAIContext c) : EfEntityRepositoryBase<Question, SonAIContext>(c), IQuestionDal { }
public class EfCommunityPostDal(SonAIContext c) : EfEntityRepositoryBase<CommunityPost, SonAIContext>(c), ICommunityPostDal { }
public class EfCommunityReplyDal(SonAIContext c) : EfEntityRepositoryBase<CommunityReply, SonAIContext>(c), ICommunityReplyDal { }
public class EfProductDal(SonAIContext c) : EfEntityRepositoryBase<Product, SonAIContext>(c), IProductDal { }
public class EfProductRegistrationDal(SonAIContext c) : EfEntityRepositoryBase<ProductRegistration, SonAIContext>(c), IProductRegistrationDal { }
public class EfStockItemDal(SonAIContext c) : EfEntityRepositoryBase<StockItem, SonAIContext>(c), IStockItemDal { }
public class EfPrescriptionDal(SonAIContext c) : EfEntityRepositoryBase<Prescription, SonAIContext>(c), IPrescriptionDal { }
public class EfPrescriptionTemplateDal(SonAIContext c) : EfEntityRepositoryBase<PrescriptionTemplate, SonAIContext>(c), IPrescriptionTemplateDal { }
public class EfPrescriptionApplicationDal(SonAIContext c) : EfEntityRepositoryBase<PrescriptionApplication, SonAIContext>(c), IPrescriptionApplicationDal { }
public class EfAuditLogDal(SonAIContext c) : EfEntityRepositoryBase<AuditLog, SonAIContext>(c), IAuditLogDal { }
public class EfFieldCropDal(SonAIContext c) : EfEntityRepositoryBase<FieldCrop, SonAIContext>(c), IFieldCropDal { }
public class EfActiveIngredientDal(SonAIContext c) : EfEntityRepositoryBase<ActiveIngredient, SonAIContext>(c), IActiveIngredientDal { }
public class EfConversationDal(SonAIContext c) : EfEntityRepositoryBase<Conversation, SonAIContext>(c), IConversationDal { }
public class EfChatMessageDal(SonAIContext c) : EfEntityRepositoryBase<ChatMessage, SonAIContext>(c), IChatMessageDal { }
public class EfGeoPlaceDal(SonAIContext c) : EfEntityRepositoryBase<GeoPlace, SonAIContext>(c), IGeoPlaceDal { }
public class EfFarmerFollowDal(SonAIContext c) : EfEntityRepositoryBase<FarmerFollow, SonAIContext>(c), IFarmerFollowDal { }
public class EfForumCategoryDal(SonAIContext c) : EfEntityRepositoryBase<ForumCategory, SonAIContext>(c), IForumCategoryDal { }
public class EfForumTopicDal(SonAIContext c) : EfEntityRepositoryBase<ForumTopic, SonAIContext>(c), IForumTopicDal { }
public class EfForumReplyDal(SonAIContext c) : EfEntityRepositoryBase<ForumReply, SonAIContext>(c), IForumReplyDal { }
public class EfFieldSatelliteObservationDal(SonAIContext c) : EfEntityRepositoryBase<FieldSatelliteObservation, SonAIContext>(c), IFieldSatelliteObservationDal { }
public class EfFieldSatelliteSceneDal(SonAIContext c) : EfEntityRepositoryBase<FieldSatelliteScene, SonAIContext>(c), IFieldSatelliteSceneDal { }
public class EfFieldSatelliteStateDal(SonAIContext c) : EfEntityRepositoryBase<FieldSatelliteState, SonAIContext>(c), IFieldSatelliteStateDal { }
public class EfReminderDal(SonAIContext c) : EfEntityRepositoryBase<Reminder, SonAIContext>(c), IReminderDal { }
public class EfSupportProgramDal(SonAIContext c) : EfEntityRepositoryBase<SupportProgram, SonAIContext>(c), ISupportProgramDal { }
public class EfFarmProfileDal(SonAIContext c) : EfEntityRepositoryBase<FarmProfile, SonAIContext>(c), IFarmProfileDal { }
public class EfInsurancePolicyDal(SonAIContext c) : EfEntityRepositoryBase<InsurancePolicy, SonAIContext>(c), IInsurancePolicyDal { }
public class EfPushDeviceDal(SonAIContext c) : EfEntityRepositoryBase<PushDevice, SonAIContext>(c), IPushDeviceDal { }
public class EfNotificationLogDal(SonAIContext c) : EfEntityRepositoryBase<NotificationLog, SonAIContext>(c), INotificationLogDal { }
public class EfSystemSettingDal(SonAIContext c) : EfEntityRepositoryBase<SystemSetting, SonAIContext>(c), ISystemSettingDal { }
