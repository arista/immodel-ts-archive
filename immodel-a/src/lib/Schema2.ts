import * as I from "./IndexTypes"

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

// number property types
type NumberPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type NumberPropertySchema<Flags extends PropertySchemaFlags> = {
  kind: "number"
  options: NumberPropertySchemaOptions
  flags: Flags
}

// boolean property types
type BooleanPropertySchemaOptions = PrimitivePropertySchemaOptions & {}

type BooleanPropertySchema<Flags extends PropertySchemaFlags> = {
  kind: "boolean"
  options: BooleanPropertySchemaOptions
  flags: Flags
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
type InferEntityInstanceType<Props extends PropertySchemas> = {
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

export type InferConstructProps<E extends EntitySchemaSpec<any, any>> =
  E["constructPropsType"]
export type InferInstanceType<E extends EntitySchemaSpec<any, any>> =
  E["instanceType"]
export type InferClassType<E extends EntitySchemaSpec<any, any>> =
  E["classType"]

// Class-level properties (indexes, etc.)
type ClassPropertySchema =
  | UniqueIndexPropertySchema<any>
  | ManyIndexPropertySchema<any>

type ClassPropertySchemas = Record<string, ClassPropertySchema>

type UniqueIndexPropertySchemaOptions = {}

type UniqueIndexPropertySchema<T> = {
  kind: "uniqueIndex"
  key: string
  options: UniqueIndexPropertySchemaOptions
  indexType: T
}

type ManyIndexPropertySchemaOptions<
  Subindexes extends ClassPropertySchemas = {},
> = {
  subindexes?: Subindexes
}

type ManyIndexPropertySchema<T> = {
  kind: "manyIndex"
  key: string
  options: ManyIndexPropertySchemaOptions
  indexType: T
}

export type InferEntityClassType<Props extends ClassPropertySchemas> = {
  [K in keyof Props]: ToReadonly<InferEntityClassPropType<Props[K]>>
}

type InferEntityClassPropType<Prop extends ClassPropertySchema> =
  Prop["kind"] extends "uniqueIndex"
    ? Prop["indexType"]
    : Prop["kind"] extends "manyIndex"
      ? Prop["indexType"]
      : never

// The EntitySchemaSpec, storing the schema configuration for an
// entity type
export class EntitySchemaSpec<
  EntityProps extends PropertySchemas,
  EntityClassProps extends ClassPropertySchemas,
> {
  readonly constructPropsType =
    null as any as InferEntityConstructType<EntityProps>
  readonly instanceType = null as any as InferEntityInstanceType<EntityProps>
  readonly classType = null as any as InferEntityClassType<EntityClassProps>

  constructor(
    public opts: EntityOptions<any, any>,
    public instanceProps: EntityProps,
    public classProps: EntityClassProps
  ) {}

  props<P extends PropertySchemas>(
    fn: (ctx: EntityPropertyBuilder<InferEntityInstanceType<EntityProps>>) => P
  ): EntitySchemaSpec<EntityProps & P, EntityClassProps> {
    const builder = new EntityPropertyBuilder<
      InferEntityInstanceType<EntityProps>
    >()
    const p = fn(builder)
    return new EntitySchemaSpec(
      this.opts,
      {
        ...this.instanceProps,
        ...p,
      },
      this.classProps
    )
  }

  indexes<P extends ClassPropertySchemas>(
    fn: (
      ctx: EntityIndexesBuilder<
        EntityProps,
        InferEntityInstanceType<EntityProps>
      >
    ) => P
  ): EntitySchemaSpec<EntityProps, EntityClassProps & P> {
    const builder = new EntityIndexesBuilder<
      EntityProps,
      InferEntityInstanceType<EntityProps>
    >()
    const p = fn(builder)
    return new EntitySchemaSpec(this.opts, this.instanceProps, {
      ...this.classProps,
      ...p,
    })
  }
}

export class EntityPropertyBuilder<EntityInstance> {
  string<Options extends StringPropertySchemaOptions>(
    options: Options = {} as any
  ): StringPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
    return {
      kind: "string",
      options,
      flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
    }
  }

  number<Options extends NumberPropertySchemaOptions>(
    options: Options = {} as any
  ): NumberPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
    return {
      kind: "number",
      options,
      flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
    }
  }

  boolean<Options extends BooleanPropertySchemaOptions>(
    options: Options = {} as any
  ): BooleanPropertySchema<InferPrimitivePropertySchemaFlags<Options>> {
    return {
      kind: "boolean",
      options,
      flags: null as any as InferPrimitivePropertySchemaFlags<Options>,
    }
  }

  computed<Options extends ComputedPropertySchemaOptions>(
    fn: (entity: EntityInstance) => any,
    options: Options = {} as any
  ): ComputedPropertySchema<
    EntityInstance,
    InferComputedPropertySchemaFlags<Options>
  > {
    return {
      kind: "computed",
      fn,
      options,
      flags: null as any as InferComputedPropertySchemaFlags<Options>,
    }
  }
}

export class EntityIndexesBuilder<
  EntityProps extends PropertySchemas,
  EntityInstance,
> {
  uniqueIndex<K extends string & keyof EntityProps>(
    key: K,
    options: UniqueIndexPropertySchemaOptions = {}
  ): UniqueIndexPropertySchema<
    I.MapIndex<
      EntityInstance,
      InferEntityPropType<EntityProps[K]>,
      EntityInstance
    >
  > {
    return {
      kind: "uniqueIndex",
      key,
      options,
      indexType: null as any as I.MapIndex<
        EntityInstance,
        InferEntityPropType<EntityProps[K]>,
        EntityInstance
      >,
    }
  }

  manyIndex<
    K extends string & keyof EntityProps,
    Subindexes extends ClassPropertySchemas = {},
  >(
    key: K,
    options: ManyIndexPropertySchemaOptions<Subindexes> = {}
  ): ManyIndexPropertySchema<
    I.MapIndex<
      EntityInstance,
      InferEntityPropType<EntityProps[K]>,
      InferSubindexAccessors<Subindexes>
    >
  > {
    return {
      kind: "manyIndex",
      key,
      options,
      indexType: null as any as I.MapIndex<
        EntityInstance,
        InferEntityPropType<EntityProps[K]>,
        InferSubindexAccessors<Subindexes>
      >,
    }
  }
}

type InferSubindexAccessors<Subindexes extends ClassPropertySchemas> =
  InferEntityClassType<Subindexes>

export type EntityOptions<
  BaseProps extends PropertySchemas,
  BaseClassProps extends ClassPropertySchemas,
> = {
  extends?: EntitySchemaSpec<BaseProps, BaseClassProps>
}

export function entity(): EntitySchemaSpec<{}, {}>

export function entity<Extends extends EntitySchemaSpec<any, any>>(options: {
  extends: Extends
}): EntitySchemaSpec<
  Extends extends EntitySchemaSpec<infer P, infer C> ? P : {},
  {}
>

export function entity(options?: EntityOptions<any, any>) {
  if (options?.extends) {
    return new EntitySchemaSpec(options, options.extends.instanceProps, {})
  } else {
    return new EntitySchemaSpec(options ?? {}, {}, {})
  }
}
