type PropertySchema = PrimitivePropertySchema | ComputedPropertySchema<any, any>

type PropertySchemas = Record<string, PropertySchema>

type PropertySchemaOptions = {
  readonly optional?: boolean
  readonly mutable?: boolean
}

// The flags represent the info that we need to carry around in the
// type system, which can differ slightly from the
// PropertySchemaOptions.  These flags are used, for example, by
// InferEntityConstructType, etc.
type PropertySchemaFlags = {
  readonly optional: boolean
  readonly mutable: boolean
  readonly nullable: boolean
  readonly computed: boolean
}

type InferPropertySchemaFlags<T extends PropertySchemaOptions> = {
  optional: T["optional"] extends true ? true : false
  mutable: T["mutable"] extends true ? true : false
  nullable: false
  computed: false
}

type IsOptional<T extends PropertySchemaFlags> = T["optional"]
type IsMutable<T extends PropertySchemaFlags> = T["mutable"]
type IsNullable<T extends PropertySchemaFlags> = T["nullable"]
type IsComputed<T extends PropertySchemaFlags> = T["computed"]

type PrimitivePropertySchema =
  | StringPropertySchema<any>
  | NumberPropertySchema<any>
  | BooleanPropertySchema<any>

type PrimitivePropertySchemaOptions = PropertySchemaOptions & {
  readonly nullable?: boolean
}

type InferPrimitivePropertySchemaFlags<
  T extends PrimitivePropertySchemaOptions,
> = {
  optional: T["optional"] extends true ? true : false
  mutable: T["mutable"] extends true ? true : false
  nullable: T["nullable"] extends true ? true : false
  computed: false
}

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

// computed properties
type ComputedPropertySchemaOptions = {}

type InferComputedPropertySchemaFlags<T extends ComputedPropertySchemaOptions> =
  {
    optional: false
    mutable: false
    nullable: false
    computed: true
  }

type ComputedPropertySchema<EntityType, Flags extends PropertySchemaFlags> = {
  kind: "computed"
  fn: (entity: EntityType) => any
  options: ComputedPropertySchemaOptions
  flags: Flags
}

export function computed<
  EntityType,
  Options extends ComputedPropertySchemaOptions,
>(
  fn: (entity: EntityType) => any,
  options: Options = {} as any
): ComputedPropertySchema<
  EntityType,
  InferComputedPropertySchemaFlags<Options>
> {
  return {
    kind: "computed",
    fn,
    options,
    flags: null as any as InferComputedPropertySchemaFlags<Options>,
  }
}

type ValidateComputedProps<BaseEntityType, P extends PropertySchemas> = {
  [K in keyof P]: P[K] extends ComputedPropertySchema<infer InputType, any>
    ? InputType extends BaseEntityType
      ? P[K]
      : //      : `⚠️ Invalid input to computed property '${Extract<K, string>}': expected ${stringify<BaseEntityType>}, got ${stringify<InputType>}`
        never
    : P[K]
}

type CheckComputedPropInput<BaseEntityType, P extends PropertySchema> =
  P extends ComputedPropertySchema<infer ActualEntityType, any>
    ? [ActualEntityType] extends [BaseEntityType]
      ? P
      : never
    : P

type CheckAllComputedProps<BaseEntityType, P extends PropertySchemas> = {
  [K in keyof P]: CheckComputedPropInput<BaseEntityType, P[K]>
}

// The type passed in by the application when constructing a new
// entity.  This respects the optional declaration, and ignores the
// mutable declaration
export type InferEntityConstructType<Props extends PropertySchemas> =
  InferRequiredEntityConstructProps<Props> &
    InferOptionalEntityConstructProps<Props>

type InferRequiredEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsComputed<Props[K]["flags"]> extends true
    ? never
    : IsOptional<Props[K]["flags"]> extends true
      ? never
      : K]: InferEntityPropType<Props[K]>
}

type InferOptionalEntityConstructProps<Props extends PropertySchemas> = {
  [K in keyof Props as IsComputed<Props[K]["flags"]> extends true
    ? never
    : IsOptional<Props[K]["flags"]> extends true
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
        : Prop extends {kind: "computed"; fn: (entity: any) => any}
          ? ReturnType<Prop["fn"]>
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

  props<P extends PropertySchemas>(
    fn: (ctx: PropertyBuilder<InferEntityInstanceType<EntityProps>>) => P
  ): EntitySchemaSpec<EntityProps & P> {
    const builder: PropertyBuilder<InferEntityInstanceType<EntityProps>> = {
      string: (options = {} as any) => string(options),
      number: (options = {} as any) => number(options),
      boolean: (options = {} as any) => boolean(options),
      computed: (fn) => computed(fn),
    }

    const p = fn(builder)
    return new EntitySchemaSpec(this.opts, {
      ...this.instanceProps,
      ...p,
    })
  }
}

type PropertyBuilder<EntityInstance> = {
  string: <Options extends StringPropertySchemaOptions>(
    options?: Options
  ) => StringPropertySchema<InferPrimitivePropertySchemaFlags<Options>>

  number: <Options extends NumberPropertySchemaOptions>(
    options?: Options
  ) => NumberPropertySchema<InferPrimitivePropertySchemaFlags<Options>>

  boolean: <Options extends BooleanPropertySchemaOptions>(
    options?: Options
  ) => BooleanPropertySchema<InferPrimitivePropertySchemaFlags<Options>>

  computed: <R>(fn: (e: EntityInstance) => R) => ComputedPropertySchema<
    EntityInstance,
    {
      optional: false
      mutable: false
      nullable: false
      computed: true
    }
  >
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
