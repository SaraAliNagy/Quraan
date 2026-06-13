import { TranslationKey } from './en';

export const arMessages: Record<TranslationKey, string> = {
  'common.operationSuccess': 'تمت العملية بنجاح',
  'common.recordsRetrieved': 'تم استرجاع السجلات بنجاح',
  'common.validationFailed': 'فشل التحقق من صحة البيانات',
  'common.unexpectedError': 'حدث خطأ غير متوقع',

  'app.ready.databaseNotReady': 'اتصال قاعدة البيانات غير جاهز',
  'app.ready.acceptingTraffic': 'التطبيق جاهز لاستقبال الطلبات',
  'app.health.connectedAndResponsive': 'متصل ويستجيب بشكل طبيعي',
  'app.health.connectionState': 'حالة الاتصال: {state}',
  'app.health.unexpectedRedisResponse': 'استجابة غير متوقعة: {result}',

  'auth.login.success': 'تم تسجيل الدخول بنجاح',
  'auth.forgotPassword.success': 'إذا كان البريد الإلكتروني مسجلاً، سيصلك رابط إعادة التعيين',
  'auth.resetPassword.success': 'تم تحديث كلمة المرور بنجاح',
  'auth.refresh.success': 'تم تحديث الرمز بنجاح',
  'auth.logout.success': 'تم تسجيل الخروج بنجاح',
  'auth.logoutAll.success': 'تم إنهاء جميع الجلسات بنجاح',
  'auth.me.success': 'تم استرجاع بيانات المستخدم بنجاح',

  'capabilities.read.success': 'تم استرجاع الصلاحيات بنجاح',
  'capabilities.get.success': 'تم استرجاع الصلاحية بنجاح',
  'capabilities.update.success': 'تم تحديث الصلاحية بنجاح',
  'capabilities.delete.success': 'تم حذف الصلاحية بنجاح',

  'roles.read.success': 'تم استرجاع الأدوار بنجاح',
  'roles.get.success': 'تم استرجاع الدور بنجاح',
  'roles.create.success': 'تم إنشاء الدور بنجاح',
  'roles.update.success': 'تم تحديث الدور بنجاح',
  'roles.delete.success': 'تم حذف الدور بنجاح',

  'users.read.success': 'تم استرجاع المستخدمين بنجاح',
  'users.get.success': 'تم استرجاع المستخدم بنجاح',
  'users.create.success': 'تم إنشاء المستخدم بنجاح',
  'users.update.success': 'تم تحديث المستخدم بنجاح',
  'users.delete.success': 'تم حذف المستخدم بنجاح',
  'users.restore.success': 'تمت استعادة المستخدم بنجاح',
  'users.resetPassword.success': 'تم إعادة تعيين كلمة المرور بنجاح',

  'questionTypes.read.success': 'تم استرجاع أنواع الأسئلة بنجاح',
  'questionTypes.get.success': 'تم استرجاع نوع السؤال بنجاح',
  'questionTypes.create.success': 'تم إنشاء نوع السؤال بنجاح',
  'questionTypes.update.success': 'تم تحديث نوع السؤال بنجاح',
  'questionTypes.delete.success': 'تم حذف نوع السؤال بنجاح',

  'questions.read.success': 'تم استرجاع الأسئلة بنجاح',
  'questions.get.success': 'تم استرجاع السؤال بنجاح',
  'questions.create.success': 'تم إنشاء السؤال بنجاح',
  'questions.update.success': 'تم تحديث السؤال بنجاح',
  'questions.delete.success': 'تم حذف السؤال بنجاح',
  'questions.restore.success': 'تمت استعادة السؤال بنجاح',

  'quizAttempts.previewCount.success': 'تم استرجاع عدد الأسئلة بنجاح',
  'quizAttempts.start.success': 'تم بدء الاختبار بنجاح',
  'quizAttempts.resume.success': 'تم استرجاع الاختبار القابل للاستكمال بنجاح',
  'quizAttempts.get.success': 'تم استرجاع الاختبار بنجاح',
  'quizAttempts.saveAnswers.success': 'تم حفظ الإجابات بنجاح',
  'quizAttempts.submit.success': 'تم تسليم الاختبار بنجاح',
  'quizAttempts.abandon.success': 'تم إلغاء الاختبار بنجاح',
  'quizAttempts.listMine.success': 'تم استرجاع اختباراتك بنجاح',
  'quizAttempts.getMine.success': 'تم استرجاع الاختبار بنجاح',
  'quizAttempts.listAdmin.success': 'تم استرجاع التسليمات بنجاح',
  'quizAttempts.getAdmin.success': 'تم استرجاع التسليم بنجاح',

  'errors.auth.missingAuthorizationHeader': 'رأس التفويض مفقود أو غير صالح',
  'errors.auth.accessTokenExpired': 'انتهت صلاحية رمز الوصول',
  'errors.auth.invalidAccessToken': 'رمز الوصول غير صالح',
  'errors.auth.invalidCredentials': 'بيانات الاعتماد غير صحيحة',
  'errors.auth.invalidRefreshToken': 'رمز التحديث غير صالح',
  'errors.auth.refreshTokenRevoked': 'تم إلغاء رمز التحديث',
  'errors.auth.userInactive': 'المستخدم غير موجود أو غير نشط',
  'errors.auth.userNotFound': 'المستخدم الموثق غير موجود',
  'errors.auth.accountDisabled': 'تم تعطيل هذا الحساب',
  'errors.auth.missingUserContext': 'سياق المستخدم الموثق غير متوفر',

  'errors.authorization.noCapabilities': 'لا توجد صلاحيات للمستخدم الحالي',
  'errors.authorization.insufficientPermissions': 'الصلاحيات غير كافية',

  'errors.capabilities.notFound': 'الصلاحية غير موجودة',
  'errors.capabilities.notRemovable': 'لا يمكن حذف هذه الصلاحية',
  'errors.capabilities.slugImmutable':
    'لا يمكن تغيير المعرّف لصلاحية غير قابلة للإزالة',

  'errors.roles.notFound': 'الدور غير موجود',
  'errors.roles.notRemovable': 'لا يمكن حذف هذا الدور',
  'errors.roles.inUse': 'لا يمكن حذف دور مُسند إلى مستخدمين',
  'errors.roles.slugImmutable': 'لا يمكن تغيير المعرّف لدور غير قابل للإزالة',

  'errors.users.notFound': 'المستخدم غير موجود',
  'errors.users.phoneTaken': 'رقم الهاتف مستخدم مسبقًا',
  'errors.users.emailTaken': 'البريد الإلكتروني مستخدم مسبقًا',

  'errors.questionTypes.notFound': 'نوع السؤال غير موجود',
  'errors.questionTypes.bilingualRequired':
    'الاسم العربي والإنجليزي لنوع السؤال مطلوبان',
  'errors.questionTypes.nameTaken':
    'اسم نوع السؤال بالعربية أو الإنجليزية مستخدم مسبقًا',
  'errors.questionTypes.inUse':
    'لا يمكن حذف نوع سؤال مرتبط بأسئلة موجودة',

  'errors.quiz.attemptNotFound': 'محاولة الاختبار غير موجودة',
  'errors.quiz.attemptNotOwned': 'ليس لديك صلاحية الوصول إلى هذه المحاولة',
  'errors.quiz.attemptAlreadySubmitted': 'تم تسليم هذه المحاولة بالفعل',
  'errors.quiz.noQuestionsForFilters': 'لا توجد أسئلة تطابق المرشحات المختارة',
  'errors.quiz.answerInvalidForFormat': 'الإجابة المرسلة غير صالحة لهذا السؤال',

  'errors.questions.notFound': 'السؤال غير موجود',
  'errors.questions.bilingualRequired':
    'القيم العربية والإنجليزية مطلوبة لنص السؤال وخياراته',
  'errors.questions.invalidSelectionChain':
    'الاختيار المحدد للجزء والحزب والربع والسورة غير صحيح',
  'errors.questions.invalidOptions':
    'يجب أن يحتوي سؤال الاختيار على خيارات صحيحة بالعربية والإنجليزية مع إجابة صحيحة ضمن النطاق',
  'errors.questions.serialNumberImmutable':
    'يتم إنشاء الرقم التسلسلي تلقائيًا ولا يمكن تعديله',
  'errors.questions.serialGenerationFailed':
    'تعذر إنشاء رقم تسلسلي فريد للسؤال',

  'groups.read.success': 'تم استرجاع المجموعات بنجاح',
  'groups.get.success': 'تم استرجاع المجموعة بنجاح',
  'groups.create.success': 'تم إنشاء المجموعة بنجاح',
  'groups.update.success': 'تم تحديث المجموعة بنجاح',
  'groups.delete.success': 'تم حذف المجموعة بنجاح',
  'groups.members.read.success': 'تم استرجاع الأعضاء بنجاح',
  'groups.members.add.success': 'تمت إضافة العضو بنجاح',
  'groups.members.remove.success': 'تمت إزالة العضو بنجاح',
  'groups.requests.read.success': 'تم استرجاع طلبات الانضمام بنجاح',
  'groups.requests.accept.success': 'تم قبول طلب الانضمام',
  'groups.requests.reject.success': 'تم رفض طلب الانضمام',
  'groups.discover.success': 'تم استرجاع المجموعات بنجاح',
  'groups.join.success': 'تم إرسال طلب الانضمام بنجاح',
  'groups.invite.generate.success': 'تم إنشاء رابط الدعوة',
  'groups.invite.preview.success': 'تم استرجاع المجموعة بنجاح',
  'groups.invite.join.success': 'لقد انضممت إلى المجموعة',
  'groups.leave.success': 'لقد غادرت المجموعة',
  'groups.memberships.success': 'تم استرجاع عضوياتك بنجاح',
  'groups.dashboard.overview.success': 'تم استرجاع نظرة عامة على المجموعة بنجاح',
  'groups.dashboard.submissions.success': 'تم استرجاع تسليمات المجموعة بنجاح',
  'groups.stats.success': 'تم استرجاع إحصاءات المجموعة بنجاح',

  'groupApplications.read.success': 'تم استرجاع الطلبات بنجاح',
  'groupApplications.get.success': 'تم استرجاع الطلب بنجاح',
  'groupApplications.create.success': 'تم إرسال الطلب بنجاح',
  'groupApplications.approve.success': 'تمت الموافقة على الطلب بنجاح',
  'groupApplications.reject.success': 'تم رفض الطلب بنجاح',

  'errors.groups.notFound': 'المجموعة غير موجودة',
  'errors.groups.notOwner': 'أنت لا تملك هذه المجموعة',
  'errors.groups.alreadyMember': 'هذا المستخدم عضو بالفعل أو لديه طلب معلق',
  'errors.groups.membershipNotFound': 'العضوية غير موجودة',
  'errors.groups.cannotJoinOwn': 'لا يمكنك الانضمام إلى مجموعة تملكها',
  'errors.groups.inviteInvalid': 'رابط الدعوة غير صالح أو منتهي الصلاحية',
  'errors.groups.memberUserNotFound': 'لا يوجد مستخدم بهذا البريد الإلكتروني أو رقم الهاتف',
  'errors.groups.ownerLimit': 'لقد وصلت إلى الحد الأقصى لعدد المجموعات التي يمكنك إنشاؤها',
  'errors.groups.memberLimit': 'وصلت هذه المجموعة إلى الحد الأقصى لعدد الأعضاء',
  'errors.groups.joinLimit': 'لقد وصلت إلى الحد الأقصى لعدد المجموعات التي يمكنك الانضمام إليها',

  'errors.groupApplications.exists': 'لديك بالفعل طلب قيد المراجعة',
  'errors.groupApplications.notFound': 'الطلب غير موجود',
  'errors.groupApplications.notPending': 'تمت مراجعة هذا الطلب بالفعل',
  'errors.groupApplications.alreadyOwner': 'أنت بالفعل مالك مجموعة',

  'errors.http.badRequest': 'طلب غير صالح',
  'errors.http.unauthorized': 'غير مصرح',
  'errors.http.forbidden': 'محظور',
  'errors.http.notFound': 'المورد غير موجود',
  'errors.http.conflict': 'تعارض في المورد',
  'errors.http.tooManyRequests': 'تم تجاوز الحد المسموح من الطلبات',
  'errors.http.serviceUnavailable': 'الخدمة غير متاحة مؤقتًا',
  'errors.http.internalServer': 'خطأ داخلي في الخادم',
};
