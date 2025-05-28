type PropertySchema = PrimitivePropertySchema

type PropertySchemas = Record<string, PropertySchema>

type PropertySchemaOptions = {
  readonly optional?: boolean
  readonly mutable?: boolean
}

type IsOptional<T extends PropertySchemaOptions> = T["optional"]
type IsMutable<T extends PropertySchemaOptions> = T["mutable"]

type PrimitivePropertySchemaOptions = PropertySchemaOptions & {
  readonly nullable?: boolean
}

type PrimitivePropertySchema = StringPropertySchema

type IsNullable<T extends PrimitivePropertySchemaOptions> = T["nullable"]

type StringPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type StringPropertySchema<Options extends StringPropertySchemaOptions = {}> = {
  kind: "string"
  options: Options
}

export function string<Options extends StringPropertySchemaOptions>(
  options: Options = {} as any
): StringPropertySchema<Options> {
  return {
    kind: "string",
    options,
  }
}

type NumberPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type NumberPropertySchema<Options extends NumberPropertySchemaOptions = {}> = {
  kind: "number"
  options: Options
}

export function number<Options extends NumberPropertySchemaOptions>(
  options: Options = {} as any
): NumberPropertySchema<Options> {
  return {
    kind: "number",
    options,
  }
}

type BooleanPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type BooleanPropertySchema<Options extends BooleanPropertySchemaOptions = {}> =
  {
    kind: "boolean"
    options: Options
  }

export function boolean<Options extends BooleanPropertySchemaOptions>(
  options: Options = {} as any
): BooleanPropertySchema<Options> {
  return {
    kind: "boolean",
    options,
  }
}

// The type passed in by the application when constructing a new
// entity.  This respects the optional declaration, and ignores the
// mutable declaration
export type InferEntityConstructType<Props extends PropertySchemas> =
  InferRequiredEntityConstructProps<Props> &
    InferOptionalEntityConstructProps<Props>

type InferRequiredEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsOptional<Props[K]["options"]> extends true
    ? never
    : K]: InferEntityPropType<Props[K]>
}

type InferOptionalEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsOptional<Props[K]["options"]> extends true
    ? K
    : never]?: InferEntityPropType<Props[K]>
}

// The actual type of an entity instance.  This ignores the optional
// declaration, and respects the mutable declaration
export type InferEntityInstanceType<Props extends PropertySchemas> = {
  [K in keyof Props]: CheckReadonlyProp<Props[K], InferEntityPropType<Props[K]>>
}

type InferEntityPropType<Prop extends PropertySchema> =
  Prop["kind"] extends "string"
    ? CheckNullableProp<Prop, string>
    : Prop["kind"] extends "number"
      ? CheckNullableProp<Prop, number>
      : Prop["kind"] extends "boolean"
        ? CheckNullableProp<Prop, boolean>
        : never

type CheckReadonlyProp<Prop extends PropertySchema, T> =
  IsMutable<Prop["options"]> extends true ? ToReadonly<T> : T
// A TS trick to turn T into readonly T
type ToReadonly<T> = {readonly value: T}["value"]

type CheckNullableProp<Prop extends PropertySchema, T> =
  IsNullable<Prop["options"]> extends true ? T | null : T

// type PropertySchemaSpec = StringPropertySchemaSpec<any, any, any>
// //  | NumberPropertySchemaSpec
// //  | BooleanPropertySchemaSpec

// type PrimitivePropertySchemaOptions<
//   Optional extends boolean,
//   Nullable extends boolean,
//   Mutable extends boolean,
// > = {
//   optional?: Optional
//   nullable?: Nullable
//   mutable?: Mutable
// }

// type StringPropertySchemaOptions<
//   Optional extends boolean,
//   Nullable extends boolean,
//   Mutable extends boolean,
// > = PrimitivePropertySchemaOptions<Optional, Nullable, Mutable> & {}

// type StringPropertySchemaSpec<
//   Optional extends boolean,
//   Nullable extends boolean,
//   Mutable extends boolean,
// > = {
//   kind: "string"
//   options: StringPropertySchemaOptions<Optional, Nullable, Mutable>
// }

// export function string<
//   Optional extends boolean,
//   Nullable extends boolean,
//   Mutable extends boolean,
// >(
//   options: StringPropertySchemaOptions<Optional, Nullable, Mutable> = {}
// ): StringPropertySchemaSpec<Optional, Nullable, Mutable> {
//   return {
//     kind: "string",
//     options,
//   }
// }

// export function number(options: NumberPropertySchemaOptions = {}): NumberPropertySchemaSpec {
//   return {
//     kind: "number",
//     options
//   }
// }

// type NumberPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

// type NumberPropertySchemaSpec = {
//   kind: "number"
//   options: NumberPropertySchemaOptions
// }

// export function boolean(options: BooleanPropertySchemaOptions = {}): BooleanPropertySchemaSpec {
//   return {
//     kind: "boolean",
//     options
//   }
// }

// type BooleanPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

// type BooleanPropertySchemaSpec = {
//   kind: "boolean"
//   options: BooleanPropertySchemaOptions
// }
