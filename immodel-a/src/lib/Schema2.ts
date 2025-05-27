type PropertySchemaSpec = StringPropertySchemaSpec<any, any, any>
//  | NumberPropertySchemaSpec
//  | BooleanPropertySchemaSpec

type PrimitivePropertySchemaOptions<
  Optional extends boolean,
  Nullable extends boolean,
  Mutable extends boolean,
> = {
  optional?: Optional
  nullable?: Nullable
  mutable?: Mutable
}

type StringPropertySchemaOptions<
  Optional extends boolean,
  Nullable extends boolean,
  Mutable extends boolean,
> = PrimitivePropertySchemaOptions<Optional, Nullable, Mutable> & {}

type StringPropertySchemaSpec<
  Optional extends boolean,
  Nullable extends boolean,
  Mutable extends boolean,
> = {
  kind: "string"
  options: StringPropertySchemaOptions<Optional, Nullable, Mutable>
}

export function string<
  Optional extends boolean,
  Nullable extends boolean,
  Mutable extends boolean,
>(
  options: StringPropertySchemaOptions<Optional, Nullable, Mutable> = {}
): StringPropertySchemaSpec<Optional, Nullable, Mutable> {
  return {
    kind: "string",
    options,
  }
}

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
