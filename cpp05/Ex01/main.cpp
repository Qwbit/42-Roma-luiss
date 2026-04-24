#include <iostream>
#include "Serializer.hpp"
#include "Data.hpp"

int main() {
    Data originalData(42, "TestData", 3.14159);
    
    std::cout << "Original data address: " << &originalData << std::endl;
    std::cout << "Original data values: " << std::endl;
    std::cout << "  ID: " << originalData.getId() << std::endl;
    std::cout << "  Name: " << originalData.getName() << std::endl;
    std::cout << "  Value: " << originalData.getValue() << std::endl;
    
    uintptr_t serialized = Serializer::serialize(&originalData);
    std::cout << "\nSerialized value: " << serialized << std::endl;
    
    Data* deserialized = Serializer::deserialize(serialized);
    std::cout << "Deserialized address: " << deserialized << std::endl;
    
    if (deserialized == &originalData) {
        std::cout << "\nPOINTERS MATCH! Deserialization successful." << std::endl;
    } else {
        std::cout << "\nPOINTERS DON'T MATCH! Deserialization failed." << std::endl;
    }
    
    std::cout << "\nDeserialized data values: " << std::endl;
    std::cout << "  ID: " << deserialized->getId() << std::endl;
    std::cout << "  Name: " << deserialized->getName() << std::endl;
    std::cout << "  Value: " << deserialized->getValue() << std::endl;
    
    return 0;
}