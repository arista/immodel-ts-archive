type PropertySchema = PrimitivePropertySchema

type PropertySchemas = Record<string, PropertySchema>

type PropertySchemaOptions = {
  readonly optional?: boolean
  readonly mutable?: boolean
}

type PrimitivePropertySchemaOptions = PropertySchemaOptions & {
  readonly nullable?: boolean
}

// The flags represent the info that we need to carry around in the
// type system, which can differ slightly from the
// PropertySchemaOptions.  These flags are used, for example, by
// InferEntityConstructType, etc.
type PropertySchemaFlags = {
  readonly optional: boolean
  readonly mutable: boolean
  readonly nullable: boolean
}

type InferPropertySchemaFlags<T extends PropertySchemaOptions> = {
  optional: T["optional"] extends true ? true : false
  mutable: T["mutable"] extends true ? true : false
  nullable: false
}

type InferPrimitivePropertySchemaFlags<
  T extends PrimitivePropertySchemaOptions,
> = {
  optional: T["optional"] extends true ? true : false
  mutable: T["mutable"] extends true ? true : false
  nullable: T["nullable"] extends true ? true : false
}

type IsOptional<T extends PropertySchemaFlags> = T["optional"]
type IsMutable<T extends PropertySchemaFlags> = T["mutable"]
type IsNullable<T extends PropertySchemaFlags> = T["nullable"]

type PrimitivePropertySchema =
  | StringPropertySchema<any>
  | NumberPropertySchema<any>
  | BooleanPropertySchema<any>

// string property types
type StringPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type StringPropertySchema<Flags extends PropertySchemaFlags> = {
  kind: "string"
  options: StringPropertySchemaOptions
  flags: Flags
}

export function string<Options extends StringPropertySchemaOptions>(
  options: Options = {} as any
): StringPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
  return {
    kind: "string",
    options,
    flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
  }
}

// number property types
type NumberPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type NumberPropertySchema<Flags extends PropertySchemaFlags> = {
  kind: "number"
  options: NumberPropertySchemaOptions
  flags: Flags
}

export function number<Options extends NumberPropertySchemaOptions>(
  options: Options = {} as any
): NumberPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
  return {
    kind: "number",
    options,
    flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
  }
}

// boolean property types
type BooleanPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type BooleanPropertySchema<Flags extends PropertySchemaFlags> = {
  kind: "boolean"
  options: BooleanPropertySchemaOptions
  flags: Flags
}

export function boolean<Options extends BooleanPropertySchemaOptions>(
  options: Options = {} as any
): BooleanPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
  return {
    kind: "boolean",
    options,
    flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
  }
}

// type NumberPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

// type NumberPropertySchema<Options extends NumberPropertySchemaOptions = {}> = {
//   kind: "number"
//   options: Options
// }

// export function number<Options extends NumberPropertySchemaOptions>(
//   options: Options = {} as any
// ): NumberPropertySchema<Options> {
//   return {
//     kind: "number",
//     options,
//   }
// }

// type BooleanPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

// type BooleanPropertySchema<Options extends BooleanPropertySchemaOptions = {}> =
//   {
//     kind: "boolean"
//     options: Options
//   }

// export function boolean<Options extends BooleanPropertySchemaOptions>(
//   options: Options = {} as any
// ): BooleanPropertySchema<Options> {
//   return {
//     kind: "boolean",
//     options,
//   }
// }

type ComputedPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type ComputedPropertySchema<
  Options extends ComputedPropertySchemaOptions = {},
> = {
  kind: "computed"
  fn: (entity: any) => any
  options: Options
}

export function computed<Options extends ComputedPropertySchemaOptions>(
  fn: (entity: any) => any,
  options: Options = {computed: true} as any
): ComputedPropertySchema<Options> {
  return {
    kind: "computed",
    fn,
    options: {
      ...options,
      computed: true,
    },
  }
}

// The type passed in by the application when constructing a new
// entity.  This respects the optional declaration, and ignores the
// mutable declaration
export type InferEntityConstructType<Props extends PropertySchemas> =
  InferRequiredEntityConstructProps<Props> &
    InferOptionalEntityConstructProps<Props>

type InferRequiredEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsOptional<Props[K]["flags"]> extends true
    ? never
    : K]: InferEntityPropType<Props[K]>
}

type InferOptionalEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsOptional<Props[K]["flags"]> extends true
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
  IsMutable<Prop["flags"]> extends true ? ToReadonly<T> : T
// A TS trick to turn T into readonly T
type ToReadonly<T> = {readonly value: T}["value"]

type CheckNullableProp<Prop extends PropertySchema, T> =
  IsNullable<Prop["flags"]> extends true ? T | null : T

export type InferConstructProps<E extends EntitySchemaSpec<any>> =
  E["constructPropsType"]
export type InferInstanceType<E extends EntitySchemaSpec<any>> =
  E["instanceType"]

export class EntitySchemaSpec<EntityProps extends PropertySchemas> {
  readonly constructPropsType =
    null as any as InferEntityConstructType<EntityProps>
  readonly instanceType = null as any as InferEntityInstanceType<EntityProps>

  constructor(
    public opts: EntityOptions<any>,
    public instanceProps: EntityProps
  ) {}

  props<P extends PropertySchemas>(p: P): EntitySchemaSpec<EntityProps & P> {
    return new EntitySchemaSpec(this.opts, {
      ...this.instanceProps,
      ...p,
    })
  }
}

export type EntityOptions<BaseProps extends PropertySchemas> = {
  extends?: EntitySchemaSpec<BaseProps>
}

export function entity<
  BaseProps extends PropertySchemas = {},
  Opts extends EntityOptions<BaseProps> = EntityOptions<BaseProps>,
>(
  options?: Opts
): EntitySchemaSpec<
  Opts extends {extends: EntitySchemaSpec<infer P>} ? P : {}
> {
  if (options?.extends) {
    return new EntitySchemaSpec(options, options.extends.props as any)
  } else {
    return new EntitySchemaSpec(options ?? {}, {} as any)
  }
}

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
