#ifndef DATA_HPP
#define DATA_HPP

#include <string>

class Data {
private:
    int id;
    std::string name;
    double value;

public:
    Data();                                 
    Data(int id, const std::string& name, double value);  
    Data(const Data& other);                 
    ~Data();                                 
    Data& operator=(const Data& other);      

    int getId() const;
    const std::string& getName() const;
    double getValue() const;
    
    void setId(int id);
    void setName(const std::string& name);
    void setValue(double value);
};

#endif 