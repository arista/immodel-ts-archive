type PropertySchemaFlags<
  IsOptional extends boolean = false,
  IsNullable extends boolean = false,
  IsMutable extends boolean = false,
> = {
  optional: IsOptional
  nullable: IsNullable
  mutable: IsMutable
}

export interface TypedSchemaElem {
  _type: any
}

export interface TypedPropertySchemaElem extends TypedSchemaElem {
  _flags: PropertySchemaFlags<any, any, any>
}

export type infer<T extends TypedSchemaElem> = T["_type"]
type isOptional<T extends TypedPropertySchemaElem> = T["_flags"]["optional"]
type isNullable<T extends TypedPropertySchemaElem> = T["_flags"]["nullable"]
type isMutable<T extends TypedPropertySchemaElem> = T["_flags"]["mutable"]

type PropertySchemaProps = {
  optional: boolean
  nullable: boolean
  mutable: boolean
}

export class PropertySchemaSpec<
  T,
  Props extends PropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
  },
> implements TypedPropertySchemaElem
{
  readonly _type = null as any as T
  readonly _flags = null as any as PropertySchemaFlags<
    Props["optional"],
    Props["nullable"],
    Props["mutable"]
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

type StringPropertySchemaProps = PropertySchemaProps & {
  minLength?: number
}

export class StringSchemaSpec<
  Props extends StringPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
  },
> extends PropertySchemaSpec<string, Props> {
  constructor(props: Props = {optional: false, nullable: false} as Props) {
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

type NumberPropertySchemaProps = PropertySchemaProps & {}

export class NumberSchemaSpec<
  Props extends NumberPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
  },
> extends PropertySchemaSpec<number, Props> {
  constructor(props: Props = {optional: false, nullable: false} as Props) {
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

type BooleanPropertySchemaProps = PropertySchemaProps & {}

export class BooleanSchemaSpec<
  Props extends BooleanPropertySchemaProps = {
    optional: false
    nullable: false
    mutable: false
  },
> extends PropertySchemaSpec<boolean, Props> {
  constructor(props: Props = {optional: false, nullable: false} as Props) {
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

export class EntitySchemaSpec<
  Props extends Record<string, PropertySchemaSpec<any, any>>,
> implements TypedSchemaElem
{
  constructor(public props: Props) {}

  _type = null as any as InferEntityType<Props>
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

export function entity<
  Props extends Record<string, PropertySchemaSpec<any, any>>,
>(props: Props): EntitySchemaSpec<Props> {
  return new EntitySchemaSpec(props)
}
