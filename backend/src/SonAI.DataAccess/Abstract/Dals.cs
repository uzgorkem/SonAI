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
