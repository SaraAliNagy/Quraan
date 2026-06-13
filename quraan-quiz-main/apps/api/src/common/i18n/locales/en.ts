export const enMessages = {
  'common.operationSuccess': 'Operation completed successfully',
  'common.recordsRetrieved': 'Records retrieved successfully',
  'common.validationFailed': 'Validation failed',
  'common.unexpectedError': 'An unexpected error occurred',

  'app.ready.databaseNotReady': 'Database connection is not ready',
  'app.ready.acceptingTraffic': 'Application is ready to accept traffic',
  'app.health.connectedAndResponsive': 'Connected and responsive',
  'app.health.connectionState': 'Connection state: {state}',
  'app.health.unexpectedRedisResponse': 'Unexpected response: {result}',

  'auth.login.success': 'Login successful',
  'auth.forgotPassword.success': 'If an account with that email exists, a reset link has been sent',
  'auth.resetPassword.success': 'Password updated successfully',
  'auth.refresh.success': 'Token refreshed successfully',
  'auth.logout.success': 'Logged out successfully',
  'auth.logoutAll.success': 'All sessions revoked successfully',
  'auth.me.success': 'User retrieved successfully',

  'capabilities.read.success': 'Capabilities retrieved successfully',
  'capabilities.get.success': 'Capability retrieved successfully',
  'capabilities.update.success': 'Capability updated successfully',
  'capabilities.delete.success': 'Capability deleted successfully',

  'roles.read.success': 'Roles retrieved successfully',
  'roles.get.success': 'Role retrieved successfully',
  'roles.create.success': 'Role created successfully',
  'roles.update.success': 'Role updated successfully',
  'roles.delete.success': 'Role deleted successfully',

  'users.read.success': 'Users retrieved successfully',
  'users.get.success': 'User retrieved successfully',
  'users.create.success': 'User created successfully',
  'users.update.success': 'User updated successfully',
  'users.delete.success': 'User deleted successfully',
  'users.restore.success': 'User restored successfully',
  'users.resetPassword.success': 'Password reset successfully',

  'questionTypes.read.success': 'Question types retrieved successfully',
  'questionTypes.get.success': 'Question type retrieved successfully',
  'questionTypes.create.success': 'Question type created successfully',
  'questionTypes.update.success': 'Question type updated successfully',
  'questionTypes.delete.success': 'Question type deleted successfully',

  'questions.read.success': 'Questions retrieved successfully',
  'questions.get.success': 'Question retrieved successfully',
  'questions.create.success': 'Question created successfully',
  'questions.update.success': 'Question updated successfully',
  'questions.delete.success': 'Question deleted successfully',
  'questions.restore.success': 'Question restored successfully',

  'quizAttempts.previewCount.success': 'Question count retrieved successfully',
  'quizAttempts.start.success': 'Quiz started successfully',
  'quizAttempts.resume.success': 'Resume candidate retrieved successfully',
  'quizAttempts.get.success': 'Quiz attempt retrieved successfully',
  'quizAttempts.saveAnswers.success': 'Answers saved successfully',
  'quizAttempts.submit.success': 'Quiz submitted successfully',
  'quizAttempts.abandon.success': 'Quiz attempt abandoned successfully',
  'quizAttempts.listMine.success': 'Your quizzes retrieved successfully',
  'quizAttempts.getMine.success': 'Your quiz retrieved successfully',
  'quizAttempts.listAdmin.success': 'Submissions retrieved successfully',
  'quizAttempts.getAdmin.success': 'Submission retrieved successfully',

  'errors.auth.missingAuthorizationHeader':
    'Missing or invalid authorization header',
  'errors.auth.accessTokenExpired': 'Access token has expired',
  'errors.auth.invalidAccessToken': 'Invalid access token',
  'errors.auth.invalidCredentials': 'Invalid credentials',
  'errors.auth.invalidRefreshToken': 'Invalid refresh token',
  'errors.auth.refreshTokenRevoked': 'Refresh token has been revoked',
  'errors.auth.userInactive': 'User not found or inactive',
  'errors.auth.userNotFound': 'Authenticated user not found',
  'errors.auth.accountDisabled': 'This account has been disabled',
  'errors.auth.missingUserContext': 'Authenticated user context is missing',

  'errors.authorization.noCapabilities':
    'No capabilities found for the current user',
  'errors.authorization.insufficientPermissions': 'Insufficient permissions',

  'errors.capabilities.notFound': 'Capability not found',
  'errors.capabilities.notRemovable': 'This capability cannot be deleted',
  'errors.capabilities.slugImmutable':
    'Slug cannot be changed for a non-removable capability',

  'errors.roles.notFound': 'Role not found',
  'errors.roles.notRemovable': 'This role cannot be deleted',
  'errors.roles.inUse': 'Cannot delete a role that is assigned to users',
  'errors.roles.slugImmutable':
    'Slug cannot be changed for a non-removable role',

  'errors.users.notFound': 'User not found',
  'errors.users.phoneTaken': 'Phone number is already in use',
  'errors.users.emailTaken': 'Email address is already in use',

  'errors.questionTypes.notFound': 'Question type not found',
  'errors.questionTypes.bilingualRequired':
    'Arabic and English question type names are required',
  'errors.questionTypes.nameTaken':
    'Arabic or English question type name is already in use',
  'errors.questionTypes.inUse':
    'Cannot delete a question type that is referenced by questions',

  'errors.quiz.attemptNotFound': 'Quiz attempt not found',
  'errors.quiz.attemptNotOwned': 'You do not have access to this quiz attempt',
  'errors.quiz.attemptAlreadySubmitted': 'This quiz attempt has already been submitted',
  'errors.quiz.noQuestionsForFilters': 'No questions match the selected filters',
  'errors.quiz.answerInvalidForFormat': 'Submitted answer is not valid for this question',

  'errors.questions.notFound': 'Question not found',
  'errors.questions.bilingualRequired':
    'Arabic and English values are required for question content and options',
  'errors.questions.invalidSelectionChain':
    'Selected part, hizb, quarter, and surah do not form a valid chain',
  'errors.questions.invalidOptions':
    'Choice questions must include valid bilingual options with a correct answer in range',
  'errors.questions.serialNumberImmutable':
    'Serial number is generated automatically and cannot be changed',
  'errors.questions.serialGenerationFailed':
    'Unable to generate a unique serial number for the question',

  'groups.read.success': 'Groups retrieved successfully',
  'groups.get.success': 'Group retrieved successfully',
  'groups.create.success': 'Group created successfully',
  'groups.update.success': 'Group updated successfully',
  'groups.delete.success': 'Group deleted successfully',
  'groups.members.read.success': 'Members retrieved successfully',
  'groups.members.add.success': 'Member added successfully',
  'groups.members.remove.success': 'Member removed successfully',
  'groups.requests.read.success': 'Join requests retrieved successfully',
  'groups.requests.accept.success': 'Join request accepted',
  'groups.requests.reject.success': 'Join request rejected',
  'groups.discover.success': 'Groups retrieved successfully',
  'groups.join.success': 'Join request submitted successfully',
  'groups.invite.generate.success': 'Invite link generated',
  'groups.invite.preview.success': 'Group retrieved successfully',
  'groups.invite.join.success': 'You have joined the group',
  'groups.leave.success': 'You have left the group',
  'groups.memberships.success': 'Your memberships retrieved successfully',
  'groups.dashboard.overview.success': 'Group overview retrieved successfully',
  'groups.dashboard.submissions.success': 'Group submissions retrieved successfully',
  'groups.stats.success': 'Group statistics retrieved successfully',

  'groupApplications.read.success': 'Applications retrieved successfully',
  'groupApplications.get.success': 'Application retrieved successfully',
  'groupApplications.create.success': 'Application submitted successfully',
  'groupApplications.approve.success': 'Application approved successfully',
  'groupApplications.reject.success': 'Application rejected successfully',

  'errors.groups.notFound': 'Group not found',
  'errors.groups.notOwner': 'You do not own this group',
  'errors.groups.alreadyMember': 'This user is already a member or has a pending request',
  'errors.groups.membershipNotFound': 'Membership not found',
  'errors.groups.cannotJoinOwn': 'You cannot join a group you own',
  'errors.groups.inviteInvalid': 'This invite link is invalid or expired',
  'errors.groups.memberUserNotFound': 'No user found with that email or phone',
  'errors.groups.ownerLimit': 'You have reached the maximum number of groups you can create',
  'errors.groups.memberLimit': 'This group has reached its maximum number of members',
  'errors.groups.joinLimit': 'You have reached the maximum number of groups you can join',

  'errors.groupApplications.exists': 'You already have a pending application',
  'errors.groupApplications.notFound': 'Application not found',
  'errors.groupApplications.notPending': 'This application has already been reviewed',
  'errors.groupApplications.alreadyOwner': 'You are already a group owner',

  'errors.http.badRequest': 'Bad request',
  'errors.http.unauthorized': 'Unauthorized',
  'errors.http.forbidden': 'Forbidden',
  'errors.http.notFound': 'Resource not found',
  'errors.http.conflict': 'Resource conflict',
  'errors.http.tooManyRequests': 'Rate limit exceeded',
  'errors.http.serviceUnavailable': 'Service temporarily unavailable',
  'errors.http.internalServer': 'Internal server error',
} as const;

export type TranslationKey = keyof typeof enMessages;
