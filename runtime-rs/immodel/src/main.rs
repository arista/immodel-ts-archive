use immodel::index::block_alloc::Bit8Alloc;
    
fn main() {
    println!("Hello, world!");

    let mut alloc = Bit8Alloc::new_empty();

    while !alloc.is_full() {
        let i = alloc.next_avail();
        println!("allocated {}", i);
        alloc.set(i);
    }
}
