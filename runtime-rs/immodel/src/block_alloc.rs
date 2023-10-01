use std::vec::Vec;

//--------------------------------------------------
#[derive(Copy, Clone)]
pub struct Bit8Alloc {
    full: u8,
}

impl Bit8Alloc {
    pub fn new(value: u8) -> Bit8Alloc {
        Bit8Alloc {
            full: value
        }
    }

    pub fn new_empty() -> Bit8Alloc {
        Bit8Alloc::new(0)
    }

    pub fn new_full() -> Bit8Alloc {
        Bit8Alloc::new(0xff)
    }

    pub fn next_avail(&self) -> usize {
        let mut bit = 0x01;
        for i in 0..=7 {
            if (self.full & bit) == 0 {
                return i;
            }
            bit <<= 1;
        }
        panic!("Assertion failed!  next_avail should not have been called on a full Bit8Alloc");
    }

    pub fn set(&mut self, index: usize) {
        self.full |= 0x01 << index;
    }

    pub fn clear(&mut self, index: usize) {
        self.full &= !(0x01 << index);
    }

    pub fn is_full(&self) -> bool {
        self.full == 0xff
    }

    pub fn is_empty(&self) -> bool {
        self.full == 0x00
    }
}

//--------------------------------------------------
#[derive(Copy, Clone)]
pub struct Bit256Alloc {
    full: [Bit8Alloc; 8],
    full_summary: Bit8Alloc,
    empty: [Bit8Alloc; 8],
    empty_summary: Bit8Alloc,
}

impl Bit256Alloc {
    pub fn new() -> Bit256Alloc {
        Bit256Alloc {
            full: [Bit8Alloc::new(0); 8],
            full_summary: Bit8Alloc::new(0),
            empty: [Bit8Alloc::new(0xff); 8],
            empty_summary: Bit8Alloc::new(0xff),
        }
    }

    pub fn next_avail(&self) -> usize {
        let ix = self.full_summary.next_avail();
        let ix2 = self.full[ix].next_avail();
        ix2
    }

    pub fn set(&mut self, index: usize) {
        let ix = index / 8;
        let bit = index % 8;

        let full = &mut self.full[ix];
        full.set(bit);
        if full.is_full() {
            self.full_summary.set(ix);
        }

        let empty = &mut self.empty[ix];
        empty.clear(bit);
        self.empty_summary.clear(ix);
    }

    pub fn clear(&mut self, index: usize) {
        let ix = index / 8;
        let bit = index % 8;

        let full = &mut self.full[ix];
        full.clear(bit);
        self.full_summary.clear(ix);

        let empty = &mut self.empty[ix];
        empty.set(bit);
        if empty.is_full() {
            self.empty_summary.set(ix);
        }
    }

    pub fn is_full(&self) -> bool {
        self.full_summary.is_full()
    }

    pub fn is_empty(&self) -> bool {
        self.empty_summary.is_full()
    }
}

//--------------------------------------------------
pub trait BlockAllocator<T> {
    fn alloc(&mut self, value: T) -> usize;
    fn free(&mut self, ptr: usize) -> ();
    fn is_full(&self) -> bool;
    fn is_empty(&self) -> bool;
    fn get(&self, ptr: usize) -> &T;
    fn get_mut(&mut self, ptr: usize) -> &mut T;
}

//--------------------------------------------------

pub trait BlockAllocatorNodeConfig<E> {
    fn get_alloc(&self) -> &Bit256Alloc;
    fn get_alloc_mut(&mut self) -> &mut Bit256Alloc;
    fn get_items(&self) -> &Vec<Option<E>>;
    fn get_items_mut(&mut self) -> &mut Vec<Option<E>>;
    fn new_item(&self) -> E;
}

//    pub struct BlockAllocatorNode {}

pub trait BlockAllocatorNode<'a, T, E: BlockAllocator<T> + 'a>: BlockAllocator<T> {
    fn get_alloc(&self) -> &Bit256Alloc;
    fn get_alloc_mut(&mut self) -> &mut Bit256Alloc;
    fn get_items(&self) -> &Vec<Option<E>>;
    fn get_items_mut(&mut self) -> &mut Vec<Option<E>>;
    fn new_item(&self) -> E;

    fn alloc(&mut self, value: T) -> usize {
        let ix = self.get_alloc().next_avail();
        let cur_len = self.get_items().len();
        for _ in cur_len..=ix {
            let new_item = Some(self.new_item());
            self.get_items_mut().push(new_item);
        }
        let item = self.get_item_mut(ix);
        let ptr2 = item.alloc(value);
        if item.is_full() {
            self.get_alloc_mut().set(ix);
        }
        (ix * 256) + ptr2
    }

    fn free(&mut self, ptr: usize) -> () {
        let SplitPtr {ix, ptr2} = SplitPtr::from_ptr(ptr);
        self.get_alloc_mut().clear(ix);
        let item = self.get_item_mut(ix);
        item.free(ptr2);
        if item.is_empty() {
            *self.get_items_mut().get_mut(ix).unwrap() = None;
        }
    }

    fn is_full(&self) -> bool {
        self.get_alloc().is_full()
    }
    
    fn is_empty(&self) -> bool {
        self.get_alloc().is_empty()
    }

    fn get(&'a self, ptr: usize) -> &T {
        let SplitPtr {ix, ptr2} = SplitPtr::from_ptr(ptr);
        self.get_item(ix).get(ptr2)
    }
    
    fn get_mut(&'a mut self, ptr: usize) -> &mut T {
        let SplitPtr {ix, ptr2} = SplitPtr::from_ptr(ptr);
        self.get_item_mut(ix).get_mut(ptr2)
    }

    fn get_item(&self, ix: usize) -> &E {
        self.get_items().get(ix).unwrap().as_ref().unwrap()
    }

    fn get_item_mut(&mut self, ix: usize) -> &mut E {
        self.get_items_mut().get_mut(ix).unwrap().as_mut().unwrap()
    }
}

struct SplitPtr {
    ix: usize,
    ptr2: usize,
}

impl SplitPtr {
    fn from_ptr(ptr:usize) -> SplitPtr {
        SplitPtr {
            ix: ptr / 256,
            ptr2: ptr % 256,
        }
    }
}

//--------------------------------------------------
pub struct BlockAllocator256<T> {
    alloc: Bit256Alloc,
    items: Vec<Option<T>>,
}

impl<T> BlockAllocator256<T> {
    pub fn new() -> BlockAllocator256<T> {
        BlockAllocator256 {
            alloc: Bit256Alloc::new(),
            items: Vec::new(),
        }
    }
}

impl<T> BlockAllocator<T> for BlockAllocator256<T> {
    fn alloc(&mut self, value: T) -> usize {
        let ptr = self.alloc.next_avail();
        self.alloc.set(ptr);
        for _ in self.items.len()..=ptr {
            self.items.push(None)
        }
        *self.items.get_mut(ptr).unwrap() = Some(value);
        ptr
    }

    fn free(&mut self, ptr: usize) {
        *self.items.get_mut(ptr).unwrap() = None;
        self.alloc.clear(ptr);
    }

    fn is_full(&self) -> bool {
        self.alloc.is_full()
    }

    fn is_empty(&self) -> bool {
        self.alloc.is_empty()
    }

    fn get(&self, ptr: usize) -> &T {
        self.items.get(ptr).unwrap().as_ref().unwrap()
    }

    fn get_mut(&mut self, ptr: usize) -> &mut T {
        self.items.get_mut(ptr).unwrap().as_mut().unwrap()
    }
}

//--------------------------------------------------
/*    
pub struct BlockAllocator2e16<T> {
alloc: Bit256Alloc,
items: Vec<Option<BlockAllocator256<T>>>,
    }

    impl<'a, T: 'a> BlockAllocatorNode<'a, T, BlockAllocator256<T>> for BlockAllocator2e16<T> {
        fn get_alloc(&self) -> &Bit256Alloc {
            &self.alloc
        }
        
        fn get_alloc_mut(&mut self) -> &mut Bit256Alloc {
            &mut self.alloc
        }

        fn get_items(&self) -> &Vec<Option<BlockAllocator256<T>>> {
            &self.items
        }
            
        fn get_items_mut(&mut self) -> &mut Vec<Option<BlockAllocator256<T>>> {
            &mut self.items
        }

        fn new_item(&self) -> BlockAllocator256<T> {
            BlockAllocator256::new()
        }
    }
*/

    //--------------------------------------------------
/*    
    pub struct BlockAllocator2e24<T> {
        alloc: Bit256Alloc,
        items: Vec<Option<BlockAllocator2e16<T>>>,
    }

    impl<'a, T: 'a> BlockAllocatorNode<'a, T, BlockAllocator2e16<T>> for BlockAllocator2e24<T> {
        fn get_alloc(&self) -> &Bit256Alloc {
            &self.alloc
        }
        
        fn get_alloc_mut(&mut self) -> &mut Bit256Alloc {
            &mut self.alloc
        }

        fn get_items(&self) -> &Vec<Option<BlockAllocator2e16<T>>> {
            &self.items
        }
            
        fn get_items_mut(&mut self) -> &mut Vec<Option<BlockAllocator2e16<T>>> {
            &mut self.items
        }

        fn new_item(&self) -> BlockAllocator2e16<T> {
            BlockAllocator2e16::new()
        }
    }
*/

    /*
    //--------------------------------------------------
    pub struct BlockAllocatorNode<T, A: BlockAllocator<T>> {
        alloc: Bit256Alloc,
        items: Vec<Option<A>>,
    }

    impl<T, A: BlockAllocator<T>> BlockAllocatorNode<T, A> {
        pub fn new() -> BlockAllocatorNode<T, A> {
            BlockAllocatorNode {
                alloc: Bit256Alloc::new(),
                items: Vec::new(),
            }
        }
    }

    impl<T> BlockAllocator<T> for BlockAllocatorNode<T> {
        fn alloc(&mut self, value: T) -> usize {
            let ix = self.alloc.next_avail();
            self.alloc.set(ix);
            for _ in self.items.len()..=ix {
                self.items.push(None)
            }
            *self.get_mut(ix) = Some(value);
            ix
        }

        fn free(&mut self, ptr: usize) {
            *self.get_mut(ptr) = None;
            self.alloc.clear(ptr);
        }

        fn is_full(&self) -> bool {
            self.alloc.is_full()
        }

        fn is_empty(&self) -> bool {
            self.alloc.is_empty()
        }

        fn get(&self, ptr: usize) -> &T {
            self.items.get(ptr).unwrap().as_ref().unwrap()
        }

        fn get_mut(&mut self, ptr: usize) -> &mut T {
            self.items.get_mut(ptr).unwrap().as_mut().unwrap()
        }
    }
*/

