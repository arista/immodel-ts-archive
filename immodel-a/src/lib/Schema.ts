// Functions that the application uses to build up the model schema.
// Most of the work goes into also carrying type information about the
// model's values (entities, etc.)

interface TypedSchemaElem {
  _type: any
}

export type infer<T extends TypedSchemaElem> = T["_type"]
export type entityType<T extends EntitySchemaSpec<any>> = T["_type"]
export type entitiesType<T extends EntitySchemaSpec<any>> = T["_entitiesType"]

//--------------------------------------------------
// Property types

interface TypedPropertySchemaElem extends TypedSchemaElem {
  _flags: PropertySchemaFlags<any, any, any, any>
}

type PropertySchemaFlags<
  IsOptional extends boolean = false,
  IsNullable extends boolean = false,
  IsMutable extends boolean = false,
  IsComputed extends boolean = false,
> = {
  optional: IsOptional
  nullable: IsNullable
  mutable: IsMutable
  computed: IsComputed
}

type isOptional<T extends TypedPropertySchemaElem> = T["_flags"]["optional"]
type isNullable<T extends TypedPropertySchemaElem> = T["_flags"]["nullable"]
type isMutable<T extends TypedPropertySchemaElem> = T["_flags"]["mutable"]
type isComputed<T extends TypedPropertySchemaElem> = T["_flags"]["computed"]

type PropertySchemaProps = {
  readonly optional: boolean
  readonly nullable: boolean
  readonly mutable: boolean
  readonly computed: boolean
}

const propertySchemaPropsDefault: PropertySchemaProps = {
  optional: false,
  nullable: false,
  mutable: false,
  computed: false,
}

export class PropertySchemaSpec<
  T,
  Props extends PropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
    computed: false
  },
> implements TypedPropertySchemaElem
{
  // "null as any as ..." is a TS trick to effectively assign a
  // property's type without actually assigning a value of that type.
  // This lets the type be read by type operators such as ["_type"]
  // and ["_flags"]
  readonly _type = null as any as T
  readonly _flags = null as any as PropertySchemaFlags<
    Props["optional"],
    Props["nullable"],
    Props["mutable"],
    Props["computed"]
  >

  constructor(public props: Props) {}

  protected cloneWithProps<NewProps extends PropertySchemaProps>(
    newProps: NewProps
  ): PropertySchemaSpec<T, NewProps> {
    return new PropertySchemaSpec<T, NewProps>(newProps)
  }

  optional(): PropertySchemaSpec<
    T,
    Omit<Props, "optional"> & {optional: true}
  > {
    return this.cloneWithProps({
      ...this.props,
      optional: true,
    })
  }

  nullable(): PropertySchemaSpec<
    T,
    Omit<Props, "nullable"> & {nullable: true}
  > {
    return this.cloneWithProps({
      ...this.props,
      nullable: true,
    })
  }

  mutable(): PropertySchemaSpec<T, Omit<Props, "mutable"> & {mutable: true}> {
    return this.cloneWithProps({
      ...this.props,
      mutable: true,
    })
  }
}

//--------------------------------------------------
// String property types

type StringPropertySchemaProps = PropertySchemaProps & {
  // this is just to show an example of how to set more constraints on a property
  minLength?: number
}

export class StringSchemaSpec<
  Props extends StringPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
    computed: false
  },
> extends PropertySchemaSpec<string, Props> {
  constructor(props: Props = propertySchemaPropsDefault as Props) {
    super(props)
  }

  protected override cloneWithProps<NewProps extends StringPropertySchemaProps>(
    newProps: NewProps
  ): StringSchemaSpec<NewProps> {
    return new StringSchemaSpec(newProps)
  }

  minLength(length: number): StringSchemaSpec<Props & {minLength: number}> {
    return this.cloneWithProps({
      ...this.props,
      minLength: length,
    })
  }
}

export function string() {
  return new StringSchemaSpec()
}

//--------------------------------------------------
// Number property types

type NumberPropertySchemaProps = PropertySchemaProps & {}

export class NumberSchemaSpec<
  Props extends NumberPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
    computed: false
  },
> extends PropertySchemaSpec<number, Props> {
  constructor(props: Props = propertySchemaPropsDefault as Props) {
    super(props)
  }

  protected override cloneWithProps<NewProps extends NumberPropertySchemaProps>(
    newProps: NewProps
  ): NumberSchemaSpec<NewProps> {
    return new NumberSchemaSpec(newProps)
  }
}

export function number() {
  return new NumberSchemaSpec()
}

//--------------------------------------------------
// Boolean property types

type BooleanPropertySchemaProps = PropertySchemaProps & {}

export class BooleanSchemaSpec<
  Props extends BooleanPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
    computed: false
  },
> extends PropertySchemaSpec<boolean, Props> {
  constructor(props: Props = propertySchemaPropsDefault as Props) {
    super(props)
  }

  protected override cloneWithProps<
    NewProps extends BooleanPropertySchemaProps,
  >(newProps: NewProps): BooleanSchemaSpec<NewProps> {
    return new BooleanSchemaSpec(newProps)
  }
}

export function boolean() {
  return new BooleanSchemaSpec()
}

//--------------------------------------------------
// Computed property types

type ComputedPropertySchemaProps = PropertySchemaProps & {}

export class ComputedPropertySchemaSpec<
  Fn extends (e: any) => any,
> extends PropertySchemaSpec<
  ReturnType<Fn>,
  {
    optional: false
    nullable: false
    mutable: false
    computed: true
  }
> {
  constructor(public compute: Fn) {
    super({
      optional: false,
      nullable: false,
      mutable: false,
      computed: true,
    })
  }

  protected override cloneWithProps<
    NewProps extends ComputedPropertySchemaProps,
  >(newProps: NewProps): PropertySchemaSpec<any, any> {
    throw new Error(`Modifiers are not allowed on computed properties`)
  }
}

//--------------------------------------------------
// Index types

type IndexSchemaSpec = UniqueIndexSchemaSpec<any>

type UniqueIndexSchemaSpec<K extends string> = {
  kind: "UniqueIndex"
  property: K
}

export function uniqueIndex<K extends string>(
  property: K
): UniqueIndexSchemaSpec<K> {
  return {
    kind: "UniqueIndex",
    property,
  }
}

//--------------------------------------------------
// Entity types

export type EntityOptions<
  BaseProps extends Record<string, PropertySchemaSpec<any, any>>,
> = {
  extends?: EntitySchemaSpec<BaseProps, any>
}

export function entity<
  BaseProps extends Record<string, PropertySchemaSpec<any, any>> = {},
  Opts extends EntityOptions<BaseProps> = EntityOptions<BaseProps>,
>(
  options?: Opts
): EntitySchemaSpec<
  Opts extends {extends: EntitySchemaSpec<infer P>} ? P : {}
> {
  if (options?.extends) {
    return new EntitySchemaSpec(
      {extends: options.extends},
      options.extends.props as any,
      {}
    )
  } else {
    return new EntitySchemaSpec(
      {},
      {} as any, // cast is still needed here
      {}
    )
  }
}

export class EntitySchemaSpec<
  Props extends Record<string, PropertySchemaSpec<any, any>>,
  Indexes extends Record<string, IndexSchemaSpec> = {},
> implements TypedSchemaElem
{
  constructor(
    public options: EntityOptions<any>,
    public props: Props,
    public _indexes: Indexes
  ) {}

  // "null as any as ..." is a TS trick to effectively assign a
  // property's type without actually assigning a value of that type.
  // This lets the type be read by type operators such as ["_type"]
  readonly _type = null as any as InferEntityType<Props>
  readonly _entitiesType = null as any as InferEntitiesType<Indexes>

  // Defines a set of named "computed function" properties, where each
  // function is passed an entity.  The type of the entity only
  // contains the properties that were defined before this call was
  // made.
  properties<NewProps extends Record<string, PropertySchemaSpec<any, any>>>(
    newProps: NewProps
  ): EntitySchemaSpec<Props & NewProps, Indexes> {
    return new EntitySchemaSpec(
      this.options,
      {
        ...this.props,
        ...newProps,
      },
      this._indexes
    )
  }

  // Defines a set of named "computed function" properties, where each
  // function is passed an entity.  The type of the entity only
  // contains the properties that were defined before this call was
  // made.
  computed<
    Computeds extends Record<string, (e: InferEntityType<Props>) => any>,
  >(
    computedFns: Computeds
  ): EntitySchemaSpec<
    Props & {
      [K in keyof Computeds]: ComputedPropertySchemaSpec<Computeds[K]>
    },
    Indexes
  > {
    const computedProps = Object.fromEntries(
      Object.entries(computedFns).map(([k, fn]) => [
        k,
        new ComputedPropertySchemaSpec(fn),
      ])
    ) as {
      [K in keyof Computeds]: ComputedPropertySchemaSpec<Computeds[K]>
    }

    return new EntitySchemaSpec(
      this.options,
      {
        ...this.props,
        ...computedProps,
      },
      this._indexes
    )
  }

  indexes<NewIndexes extends Record<string, IndexSchemaSpec>>(
    newIndexes: NewIndexes
  ): EntitySchemaSpec<Props, Indexes & NewIndexes> {
    return new EntitySchemaSpec(this.options, this.props, {
      ...this._indexes,
      ...newIndexes,
    })
  }
}

type InferEntityType<Props extends Record<string, PropertySchemaSpec<any>>> =
  InferEntityRequiredProperties<Props> & InferEntityOptionalProperties<Props>

type InferEntityRequiredProperties<
  Props extends Record<string, PropertySchemaSpec<any>>,
> = {
  [K in keyof Props as isOptional<Props[K]> extends true
    ? never
    : K]: isMutable<Props[K]> extends true
    ? DecorateWithNullability<Props[K]["_type"], isNullable<Props[K]>>
    : ReadonlyProp<
        DecorateWithNullability<Props[K]["_type"], isNullable<Props[K]>>
      >
}

type InferEntityOptionalProperties<
  Props extends Record<string, PropertySchemaSpec<any>>,
> = {
  [K in keyof Props as isOptional<Props[K]> extends true
    ? K
    : never]?: isMutable<Props[K]> extends true
    ? DecorateWithNullability<Props[K]["_type"], isNullable<Props[K]>>
    : ReadonlyProp<
        DecorateWithNullability<Props[K]["_type"], isNullable<Props[K]>>
      >
}

type DecorateWithNullability<
  T,
  Nullable extends boolean,
> = Nullable extends true ? T | null : T

type ReadonlyProp<T> = {readonly value: T}["value"]

type InferEntitiesType<Indexes extends Record<string, IndexSchemaSpec>> = {
  [K in keyof Indexes]: InferIndexType<Indexes[K]>
}

// FIXME - infer the type for real
type InferIndexType<Index extends IndexSchemaSpec> =
  Index["kind"] extends "UniqueIndex" ? Set<any> : never
