import {Test1 as T} from "@lib/index"

describe("Basic Model Operations", ()=>{
  let model!:T.Model
  let Entity1Entities!:T.Entity1Entities
  beforeEach(()=>{
    model = new T.Model()
    Entity1Entities = model.entities.Entity1
  })
  
  it("should be able to create an Entity and call getters and setters", ()=>{
    const e1 = Entity1Entities.create({
      string1: "abc",
      number1: 18,
      boolean1: true,
    })

    expect(e1.string1).toBe("abc")
    expect(e1.number1).toBe(18)
    expect(e1.boolean1).toBe(true)

    // Set some properties
    e1.string1 = "def"
    e1.number1 = 20
    e1.boolean1 = false
    
    expect(e1.string1).toBe("def")
    expect(e1.number1).toBe(20)
    expect(e1.boolean1).toBe(false)

    // Set some properties to the same values
    e1.string1 = "def"
    e1.number1 = 20
    e1.boolean1 = false
    
    expect(e1.string1).toBe("def")
    expect(e1.number1).toBe(20)
    expect(e1.boolean1).toBe(false)
  })
})
