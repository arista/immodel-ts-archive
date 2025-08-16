// A set of performance tests to compare different ways of accessing
// model objects:
//
// The test consists of creating a set of "model objects" each
// containing an initial value.  The test sums all the values, then
// goes through and increments all the values, and continues doing
// that for many iterations.

use std::time::{Instant};
use std::rc::{Rc};
use std::cell::{RefCell};
use std::sync::{Arc};
use nohash_hasher::IntMap;
use slotmap::{SlotMap, DefaultKey};

const OBJ_COUNT:usize = 100;
const ITERATIONS:u32 = 1000000;

//--------------------------------------------------

#[derive(Copy, Clone)]
struct Model1 {
    value:i32
}

trait Model1T {
    fn value(&self) -> i32;
    fn increment_value(&mut self);
}

impl Model1 {
    fn new(value:i32) -> Model1 {
        Model1 {value}
    }
}

impl Model1T for Model1 {
    fn value(&self) -> i32 {
        self.value
    }

    fn increment_value(&mut self) {
        self.value += 1;
    }
}

trait TestRun {
    fn add_values(&self, total: i64) -> i64;
    fn increment(&mut self);
}

//--------------------------------------------------

// array - the model objects are an array of structs, all kept on the
// stack

struct RunArray {
    models: [Model1; OBJ_COUNT]
}

impl RunArray {
    fn new() -> RunArray {
        let mut models:[Model1; OBJ_COUNT] = [Model1::new(0); OBJ_COUNT];
        for i in 0..OBJ_COUNT {
            models[i] = Model1::new(i.try_into().unwrap());
        }
        RunArray {models}
    }

    fn run(with_increment: bool) {
        run_test("array", with_increment, &mut RunArray::new());
    }
}

impl TestRun for RunArray {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.value());
        }
        total
    }

    fn increment(&mut self) {
        for model in &mut self.models {
            model.increment_value();
        }
    }
}

//--------------------------------------------------

// vector - the model objects are a vector of structs

struct RunVector {
    models: Vec<Model1>
}

impl RunVector {
    fn new() -> RunVector {
        let mut models:Vec<Model1> = Vec::new();
        for i in 0..OBJ_COUNT {
            models.push(Model1::new(i.try_into().unwrap()));
        }
        RunVector {models}
    }

    fn run(with_increment: bool) {
        run_test("vector", with_increment, &mut RunVector::new());
    }
}

impl TestRun for RunVector {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.value());
        }
        total
    }

    fn increment(&mut self) {
        for model in self.models.iter_mut() {
            model.increment_value();
        }
    }
}

//--------------------------------------------------

// box - the model objects are a vector of Box<>

struct RunBox {
    models: Vec<Box<Model1>>
}

impl RunBox {
    fn new() -> RunBox {
        let mut models:Vec<Box<Model1>> = Vec::new();
        for i in 0..OBJ_COUNT {
            models.push(Box::new(Model1::new(i.try_into().unwrap())))
        }
        RunBox {models}
    }

    fn run(with_increment: bool) {
        run_test("box", with_increment, &mut RunBox::new());
    }
}

impl TestRun for RunBox {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.value());
        }
        total
    }

    fn increment(&mut self) {
        for model in self.models.iter_mut() {
            model.increment_value();
        }
    }
}

//--------------------------------------------------

// rc - the model objects are a vector of Rc<>.  Note that this is not
// a realistic scenario, since this is only allowed if there is only 1
// reference counted by the Rc, which defeats the whole purpose of Rc
// in the first place.

struct RunRc {
    models: Vec<Rc<Model1>>
}

impl RunRc {
    fn new() -> RunRc {
        let mut models:Vec<Rc<Model1>> = Vec::new();
        for i in 0..OBJ_COUNT {
            models.push(Rc::new(Model1::new(i.try_into().unwrap())))
        }
        RunRc {models}
    }

    fn run(with_increment: bool) {
        run_test("rc", with_increment, &mut RunRc::new());
    }
}

impl TestRun for RunRc {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.value());
        }
        total
    }

    fn increment(&mut self) {
        for i in 0..OBJ_COUNT {
            Rc::get_mut(&mut self.models[i]).unwrap().increment_value();
        }
    }
}

//--------------------------------------------------

// arc - the model objects are a vector of Arc<>

struct RunArc {
    models: Vec<Arc<Model1>>
}

impl RunArc {
    fn new() -> RunArc {
        let mut models:Vec<Arc<Model1>> = Vec::new();
        for i in 0..OBJ_COUNT {
            models.push(Arc::new(Model1::new(i.try_into().unwrap())))
        }
        RunArc {models}
    }

    fn run(with_increment: bool) {
        run_test("arc", with_increment, &mut RunArc::new());
    }
}

impl TestRun for RunArc {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.value());
        }
        total
    }

    fn increment(&mut self) {
        for i in 0..OBJ_COUNT {
            Arc::get_mut(&mut self.models[i]).unwrap().increment_value();
        }
    }
}

//--------------------------------------------------

// refcell - the model objects are a vector of Rc<RefCell>

struct RunRefCell {
    models: Vec<Rc<RefCell<Model1>>>
}

impl RunRefCell {
    fn new() -> RunRefCell {
        let mut models:Vec<Rc<RefCell<Model1>>> = Vec::new();
        for i in 0..OBJ_COUNT {
            models.push(Rc::new(RefCell::new(Model1::new(i.try_into().unwrap()))))
        }
        RunRefCell {models}
    }

    fn run(with_increment: bool) {
        run_test("refcell", with_increment, &mut RunRefCell::new());
    }
}

impl TestRun for RunRefCell {
    fn add_values(&self, mut total: i64) -> i64 {
        for model in &self.models {
            total += i64::from(model.borrow().value());
        }
        total
    }

    fn increment(&mut self) {
        for model in self.models.iter_mut() {
            model.borrow_mut().increment_value();
        }
    }
}

//--------------------------------------------------

// index - the model objects are stored in an array, and the handles
// to the items are actually indexes into the array

struct RunIndex {
    models: [IndexHandle; OBJ_COUNT],
    model_storage: RunIndexStorage
}

struct RunIndexStorage {
    model_storage: [Option<Model1>; OBJ_COUNT],
}

impl RunIndexStorage {
    fn new() -> RunIndexStorage {
        let model_storage:[Option<Model1>; OBJ_COUNT] = [None; OBJ_COUNT];
        RunIndexStorage {model_storage}
    }
}

#[derive(Copy, Clone)]
struct IndexHandle {
    index: usize
}

impl IndexHandle {
    fn new(index: usize) -> IndexHandle {
        IndexHandle {index}
    }
}

impl RunIndex {
    fn new() -> RunIndex {
        let mut model_storage = RunIndexStorage::new();
        for i in 0..OBJ_COUNT {
            model_storage.model_storage[i] = Some(Model1::new(i.try_into().unwrap()));
        }

        let mut models:[IndexHandle; OBJ_COUNT] = [IndexHandle::new(0); OBJ_COUNT];
        for i in 0..OBJ_COUNT {
            models[i] = IndexHandle::new(i)
        }

        RunIndex {models, model_storage}
    }

    fn run(with_increment: bool) {
        run_test("index", with_increment, &mut RunIndex::new());
    }
}

impl TestRun for RunIndex {
    fn add_values(&self, mut total: i64) -> i64 {
        for model_ptr in &self.models {
            total += i64::from(self.model_storage.model_storage[model_ptr.index].unwrap().value());
        }
        total
    }

    fn increment(&mut self) {
        for model_ptr in &mut self.models {
            self.model_storage.model_storage[model_ptr.index].unwrap().increment_value();
        }
    }
}

//--------------------------------------------------

// index2 - the model objects are stored in a double-dimension vector
// and the handles to the items are actually indexes into the vector

struct RunIndex2 {
    models: [IndexHandle2; OBJ_COUNT],
    model_storage: RunIndex2Storage
}

struct RunIndex2Storage {
    model_storage: Vec<RunIndex2Storage2>
}

impl RunIndex2Storage {
    fn new() -> RunIndex2Storage {
        let model_storage:Vec<RunIndex2Storage2> = Vec::new();
        RunIndex2Storage {model_storage}
    }

    fn add_new(&mut self) -> usize {
        let ret = self.model_storage.len();
        self.model_storage.push(RunIndex2Storage2::new());
        ret
    }
}

struct RunIndex2Storage2 {
    model_storage: Vec<Model1>
}

impl RunIndex2Storage2 {
    fn new() -> RunIndex2Storage2 {
        let model_storage: Vec<Model1> = Vec::new();
        RunIndex2Storage2 {model_storage}
    }
}

#[derive(Copy, Clone)]
struct IndexHandle2 {
    index1: usize,
    index2: usize,
}

impl IndexHandle2 {
    fn new(index1: usize, index2: usize) -> IndexHandle2 {
        IndexHandle2 {index1, index2}
    }
}

impl RunIndex2 {
    fn new() -> RunIndex2 {
        let mut model_storage = RunIndex2Storage::new();
        let index1:usize = model_storage.add_new();
        let mut models:[IndexHandle2; OBJ_COUNT] = [IndexHandle2::new(0, 0); OBJ_COUNT];

        for i in 0..OBJ_COUNT {
            let index2 = model_storage.model_storage[index1].model_storage.len();
            model_storage.model_storage[index1].model_storage.push(Model1::new(i.try_into().unwrap()));
            models[i] = IndexHandle2::new(index1, index2);
        }

        RunIndex2 {models, model_storage}
    }

    fn run(with_increment: bool) {
        run_test("index2", with_increment, &mut RunIndex2::new());
    }
}

impl TestRun for RunIndex2 {
    fn add_values(&self, mut total: i64) -> i64 {
        for model_ptr in &self.models {
            let s2:&RunIndex2Storage2 = &self.model_storage.model_storage[model_ptr.index1];
            let m:&Model1 = &s2.model_storage[model_ptr.index2];
            total += i64::from(m.value());
        }
        total
    }

    fn increment(&mut self) {
        for model_ptr in &mut self.models {
            let s2:&mut RunIndex2Storage2 = &mut self.model_storage.model_storage[model_ptr.index1];
            let m:&mut Model1 = &mut s2.model_storage[model_ptr.index2];
            m.increment_value()
        }
    }
}

//--------------------------------------------------

// index2rc - the model objects are stored in a double-dimension
// vector and the handles to the items are actually indexes into the
// vector, with a RefCell around the whole thing.

struct RunRCIndex2 {
    model: RefCell<RunRCIndex2Model>
}

struct RunRCIndex2Model {
    models: [IndexHandleRC2; OBJ_COUNT],
    model_storage: RunRCIndex2Storage
}

struct RunRCIndex2Storage {
    model_storage: Vec<RunRCIndex2Storage2>
}

impl RunRCIndex2Storage {
    fn new() -> RunRCIndex2Storage {
        let model_storage:Vec<RunRCIndex2Storage2> = Vec::new();
        RunRCIndex2Storage {model_storage}
    }

    fn add_new(&mut self) -> usize {
        let ret = self.model_storage.len();
        self.model_storage.push(RunRCIndex2Storage2::new());
        ret
    }
}

struct RunRCIndex2Storage2 {
    model_storage: Vec<Model1>
}

impl RunRCIndex2Storage2 {
    fn new() -> RunRCIndex2Storage2 {
        let model_storage: Vec<Model1> = Vec::new();
        RunRCIndex2Storage2 {model_storage}
    }
}

#[derive(Copy, Clone)]
struct IndexHandleRC2 {
    index1: usize,
    index2: usize,
}

impl IndexHandleRC2 {
    fn new(index1: usize, index2: usize) -> IndexHandleRC2 {
        IndexHandleRC2 {index1, index2}
    }
}

impl RunRCIndex2 {
    fn new() -> RunRCIndex2 {
        let mut model_storage = RunRCIndex2Storage::new();
        let index1:usize = model_storage.add_new();
        let mut models:[IndexHandleRC2; OBJ_COUNT] = [IndexHandleRC2::new(0, 0); OBJ_COUNT];

        for i in 0..OBJ_COUNT {
            let index2 = model_storage.model_storage[index1].model_storage.len();
            model_storage.model_storage[index1].model_storage.push(Model1::new(i.try_into().unwrap()));
            models[i] = IndexHandleRC2::new(index1, index2);
        }

        let model = RunRCIndex2Model {models, model_storage};

        RunRCIndex2 {
            model: RefCell::new(model)
        }
    }

    fn run(with_increment: bool) {
        run_test("index2RC", with_increment, &mut RunRCIndex2::new());
    }
}

impl TestRun for RunRCIndex2 {
    fn add_values(&self, mut total: i64) -> i64 {
        let model = self.model.borrow();
        for model_ptr in model.models {
            let s2:&RunRCIndex2Storage2 = &model.model_storage.model_storage[model_ptr.index1];
            let m:&Model1 = &s2.model_storage[model_ptr.index2];
            total += i64::from(m.value());
        }
        total
    }

    fn increment(&mut self) {
        let mut model = self.model.borrow_mut();
        for model_ptr in model.models {
            let s2:&mut RunRCIndex2Storage2 = &mut model.model_storage.model_storage[model_ptr.index1];
            let m:&mut Model1 = &mut s2.model_storage[model_ptr.index2];
            m.increment_value()
        }
    }
}

//--------------------------------------------------

// map - the model objects are stored in a map with an incrementing id
// counter as the key

struct RunMap {
    model: RunMapModel
}

struct RunMapModel {
    models: [RunMapHandle; OBJ_COUNT],
    model_storage: RunMapStorage
}

struct RunMapStorage {
//    model_storage: HashMap<RunMapHandle, Model1>
    model_storage: IntMap<usize, Model1>
}

impl RunMapStorage {
    fn new() -> RunMapStorage {
//        let model_storage: HashMap<RunMapHandle, Model1> = HashMap::new();
        let model_storage: IntMap<usize, Model1> = IntMap::default();
        RunMapStorage {model_storage}
    }
}

#[derive(Copy, Clone, Eq, Hash, PartialEq)]
struct RunMapHandle {
    id: usize,
}

impl RunMapHandle {
    fn new(id: usize) -> RunMapHandle {
        RunMapHandle {id}
    }
}

impl RunMap {
    fn new() -> RunMap {
        let mut model_storage = RunMapStorage::new();
        let mut models:[RunMapHandle; OBJ_COUNT] = [RunMapHandle::new(0); OBJ_COUNT];

        for i in 0..OBJ_COUNT {
            let handle = RunMapHandle::new(usize::from(i));
            model_storage.model_storage.insert(handle.id, Model1::new(i.try_into().unwrap()));
            models[i] = handle;
        }

        let model = RunMapModel {models, model_storage};

        RunMap {
            model: model
        }
    }

    fn run(with_increment: bool) {
        run_test("map", with_increment, &mut RunMap::new());
    }
}

impl TestRun for RunMap {
    fn add_values(&self, mut total: i64) -> i64 {
        for model_ptr in self.model.models {
            let m:&Model1 = self.model.model_storage.model_storage.get(&model_ptr.id).unwrap();
            total += i64::from(m.value());
        }
        total
    }

    fn increment(&mut self) {
        for model_ptr in self.model.models {
            let m:&mut Model1 = self.model.model_storage.model_storage.get_mut(&model_ptr.id).unwrap();
            m.increment_value()
        }
    }
}

//--------------------------------------------------

// slotmap - the model objects are stored in a SlotMap

struct RunSlotMap {
    model: RunSlotMapModel
}

struct RunSlotMapModel {
    models: [DefaultKey; OBJ_COUNT],
    model_storage: RunSlotMapStorage
}

struct RunSlotMapStorage {
    model_storage: SlotMap<DefaultKey, Model1>
}

impl RunSlotMapStorage {
    fn new() -> RunSlotMapStorage {
        let model_storage: SlotMap<DefaultKey, Model1> = SlotMap::new();
        RunSlotMapStorage {model_storage}
    }
}

impl RunSlotMap {
    fn new() -> RunSlotMap {
        let mut model_storage = RunSlotMapStorage::new();
        let mut models:[DefaultKey; OBJ_COUNT] = [DefaultKey::default(); OBJ_COUNT];

        for i in 0..OBJ_COUNT {
            let model = Model1::new(i.try_into().unwrap());
            models[i] = model_storage.model_storage.insert(model);
        }

        let model = RunSlotMapModel {models, model_storage};

        RunSlotMap {
            model: model
        }
    }

    fn run(with_increment: bool) {
        run_test("slotmap", with_increment, &mut RunSlotMap::new());
    }
}

impl TestRun for RunSlotMap {
    fn add_values(&self, mut total: i64) -> i64 {
        for model_ptr in self.model.models {
            let m:&Model1 = self.model.model_storage.model_storage.get(model_ptr).unwrap();
            total += i64::from(m.value());
        }
        total
    }

    fn increment(&mut self) {
        for model_ptr in self.model.models {
            let m:&mut Model1 = self.model.model_storage.model_storage.get_mut(model_ptr).unwrap();
            m.increment_value()
        }
    }
}

//--------------------------------------------------

// slotmap - the model objects are stored in a SlotMap

struct RunSlotMapBox {
    model: RunSlotMapBoxModel
}

struct RunSlotMapBoxModel {
    models: [DefaultKey; OBJ_COUNT],
    model_storage: RunSlotMapBoxStorage
}

struct RunSlotMapBoxStorage {
    model_storage: SlotMap<DefaultKey, Box<Model1>>
}

impl RunSlotMapBoxStorage {
    fn new() -> RunSlotMapBoxStorage {
        let model_storage: SlotMap<DefaultKey, Box<Model1>> = SlotMap::new();
        RunSlotMapBoxStorage {model_storage}
    }
}

impl RunSlotMapBox {
    fn new() -> RunSlotMapBox {
        let mut model_storage = RunSlotMapBoxStorage::new();
        let mut models:[DefaultKey; OBJ_COUNT] = [DefaultKey::default(); OBJ_COUNT];

        for i in 0..OBJ_COUNT {
            let model = Box::new(Model1::new(i.try_into().unwrap()));
            models[i] = model_storage.model_storage.insert(model);
        }

        let model = RunSlotMapBoxModel {models, model_storage};

        RunSlotMapBox {
            model: model
        }
    }

    fn run(with_increment: bool) {
        run_test("slotmapbox", with_increment, &mut RunSlotMapBox::new());
    }
}

impl TestRun for RunSlotMapBox {
    fn add_values(&self, mut total: i64) -> i64 {
        for model_ptr in self.model.models {
            let m:&Model1 = self.model.model_storage.model_storage.get(model_ptr).unwrap();
            total += i64::from(m.value());
        }
        total
    }

    fn increment(&mut self) {
        for model_ptr in self.model.models {
            let m:&mut Model1 = self.model.model_storage.model_storage.get_mut(model_ptr).unwrap();
            m.increment_value()
        }
    }
}

//--------------------------------------------------

fn run_test<T>(test_name: &str, with_increment: bool, test_run: &mut T)
where T: TestRun
{
    let start_time = Instant::now();
    let mut total:i64 = 0;
    for _ in 0..ITERATIONS {
        total = test_run.add_values(total);
        if with_increment {
            test_run.increment();
        }
    }
    let end_time = Instant::now();
    let duration = end_time - start_time;
    let duration_ms:f64 = f64::try_from(i32::try_from(duration.as_millis()).unwrap()).unwrap();
    let total_iters:f64 = f64::try_from(i32::try_from(i64::try_from(ITERATIONS).unwrap() * i64::try_from(OBJ_COUNT).unwrap()).unwrap()).unwrap();
    let iters_per_msec:f64 = total_iters / duration_ms;
    println!("{}: total {}, duration {:?}, iters/ms {:?}", test_name, total, duration, iters_per_msec);
}

fn main() {
    println!("Running with just reads");
    RunArray::run(false);
    RunVector::run(false);
    RunIndex::run(false);
    RunIndex2::run(false);
    RunRCIndex2::run(false);
    RunBox::run(false);
    RunRc::run(false);
    RunArc::run(false);
    RunRefCell::run(false);
    RunMap::run(false);
    RunSlotMap::run(false);
    RunSlotMapBox::run(false);
    println!("Running with reads and writes");
    RunArray::run(true);
    RunVector::run(true);
    RunIndex::run(true);
    RunIndex2::run(true);
    RunRCIndex2::run(true);
    RunBox::run(true);
    RunRc::run(true);
    RunArc::run(true);
    RunRefCell::run(true);
    RunMap::run(true);
    RunSlotMap::run(true);
    RunSlotMapBox::run(true);
}
