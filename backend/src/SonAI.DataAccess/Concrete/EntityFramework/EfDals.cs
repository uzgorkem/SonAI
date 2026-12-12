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
