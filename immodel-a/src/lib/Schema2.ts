type PropertySchema = PrimitivePropertySchema

type PropertySchemas = Record<string, PropertySchema>

type PropertySchemaOptions = {
  readonly optional?: boolean
  readonly mutable?: boolean
  readonly computed?: boolean
}

type IsOptional<T extends PropertySchemaOptions> = T["optional"]
type IsMutable<T extends PropertySchemaOptions> = T["mutable"]
type IsComputed<T extends PropertySchemaOptions> = T["computed"]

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
