import {Schema} from "../src/lib/Schema"
import {schemaToModelFactory} from "../src/lib/dyn/ModelFactory"
import * as IRT from "../src/lib/runtime/index"

import test_schema1 from "./test-schemas/test-schema1"
import * as Schema1 from "../build/tests/generated-models/test-schema1/index"
export {Schema1}

export interface TestSchemas {
  schema1: IRT.CreateModel<Schema1.ModelConfig, Schema1.Model>
}

export class DynamicTestSchemas implements TestSchemas {
  schema1 = schemaToModelFactory<Schema1.ModelConfig, Schema1.Model>(
    test_schema1
  )
}

export class CodegenTestSchemas implements TestSchemas {
  schema1 = Schema1.createModel
}
