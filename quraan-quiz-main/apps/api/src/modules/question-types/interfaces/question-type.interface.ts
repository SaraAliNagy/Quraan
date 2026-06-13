export interface IQuestionTypeName {
  ar: string;
  en: string;
}

export interface IQuestionType {
  id: string;
  name: IQuestionTypeName;
  createdAt?: Date;
  updatedAt?: Date;
}
