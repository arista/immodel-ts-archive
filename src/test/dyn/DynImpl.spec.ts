import fs from "fs"
import {
  ModelParser,
  ASTToHModel,
  HModelToRModel,
  RM,
  DynImpl,
  Dyn,
} from "@lib/index"

describe("DynImpl", () => {
  let db!: Dyn.DynDb
  let entities!: Dyn.DynDbPackage
  beforeEach(() => {
    const inputFile = "src/test/dyn/DynImplTest1.imm"
    const inputStr = fs.readFileSync(inputFile).toString()
    const parseResult = ModelParser.parse(inputStr).root
    const hresult = ASTToHModel.convertASTToHModel(parseResult)
    RM.clearEntities()
    const rmodel = HModelToRModel.convertHModelToRModel(hresult)
    db = DynImpl.fromModel(rmodel)
    entities = db.entities
  })

  it("should create instances and get/set values", () => {
    const u1 = entities.users.User.create({name: "n1", age: 45})
    const u2 = entities.users.User.create({name: "n2", age: 20})

    expect(u1.name).toEqual("n1")
    expect(u1.age).toEqual(45)
    expect(u2.name).toEqual("n2")
    expect(u2.age).toEqual(20)

    u1.name = "xyz"
    u2.age = 15

    expect(u1.name).toEqual("xyz")
    expect(u1.age).toEqual(45)
    expect(u2.name).toEqual("n2")
    expect(u2.age).toEqual(15)

    const a1 = entities.users.Administrator.create({
      name: "a1",
      age: 30,
      departmentName: "Engineering",
    })
    const a2 = entities.users.Administrator.create({
      name: "a2",
      departmentName: "Shipping",
    })

    expect(a1.name).toEqual("a1")
    expect(a1.age).toEqual(30)
    expect(a1.departmentName).toEqual("Engineering")
    expect(a2.name).toEqual("a2")
    expect(a2.age).toEqual(null)
    expect(a2.departmentName).toEqual("Shipping")

    a1.age = null
    a2.departmentName = "Sales"

    expect(a1.name).toEqual("a1")
    expect(a1.age).toEqual(null)
    expect(a1.departmentName).toEqual("Engineering")
    expect(a2.name).toEqual("a2")
    expect(a2.age).toEqual(null)
    expect(a2.departmentName).toEqual("Sales")
  })

  it("should add instances to the indexes", () => {
    const User = entities.users.User
    const Administrator = entities.users.Administrator

    const u1 = User.create({name: "n1", age: 45})
    const u2 = User.create({name: "n2", age: 20})
    const a1 = Administrator.create({
      name: "j3",
      age: 30,
      departmentName: "Billing",
    })

    // Check User.byName
    expect(User.byName.get("n1")).toBe(u1)
    expect(User.byName.get("n2")).toBe(u2)
    expect(User.byName.get("j3")).toBe(a1)

    // Check User.byName.sortedKeys
    expect(User.byName.sortedKeys.toArray()).toEqual(["j3", "n1", "n2"])

    // Check User.byNameSort
    expect(User.byNameSort.toArray()).toEqual([u2, u1, a1])

    // Check User.byAge
    expect(User.byAge.toArray()).toEqual([u2, a1, u1])

    // Check Administrator.byDepartmentName
    expect(Administrator.byDepartmentName.get("Billing").toArray()).toEqual([
      a1,
    ])
  })
})
