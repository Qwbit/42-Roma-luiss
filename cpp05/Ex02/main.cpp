#include "Utils.hpp"
#include <iostream>

int main() {
    
    Base* instance = generate();

    
    std::cout << "Identified by pointer: ";
    identify(instance);

    
    std::cout << "Identified by reference: ";
    identify(*instance);

    
    delete instance;

    return 0;
}